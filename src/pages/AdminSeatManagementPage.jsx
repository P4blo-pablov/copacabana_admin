import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { client } from '../supabase/client';
import './AdminSeatManagementPage.css';

function AdminSeatManagementPage() {
    const { tripId } = useParams(); // Obtiene el ID del viaje de la URL (es un string UUID)
    const navigate = useNavigate();
    const [userId, setUserId] = useState(null);
    
    // --- ESTADOS ---
    const [tripDetails, setTripDetails] = useState(null);
    const [occupiedSeats, setOccupiedSeats] = useState([]); 
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    // 1. Obtener ID del usuario logeado (UUID)
    useEffect(() => {
        const fetchUser = async () => {
            const { data: { user } } = await client.auth.getUser();
            if (user) {
                setUserId(user.id);
            }
        };
        fetchUser();
    }, []);

    // 2. Cargar detalles del viaje y asientos ocupados
    useEffect(() => {
        if (!tripId) return navigate('/admin/gestion');

        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            
            try {
                // Obtener detalles del viaje
                const { data: trip, error: tripError } = await client
                    .from('viajes')
                    .select(`
                        asientos_totales, precio,
                        origen:origen_terminal_id(nombre),
                        destino:destino_terminal_id(nombre)
                    `)
                    .eq('id', tripId)
                    .single();

                if (tripError || !trip) {
                    throw new Error("No se pudo cargar la información del viaje.");
                }
                setTripDetails(trip);
                
                // Obtener asientos ocupados
                const { data: tickets, error: ticketsError } = await client
                    .from('tickets') 
                    .select('numero_asiento')
                    .eq('viaje_id', tripId);
                    
                if (ticketsError) throw new Error("Error al cargar asientos ocupados.");
                
                const seats = tickets.map(t => t.numero_asiento);
                setOccupiedSeats(seats);
                
            } catch (e) {
                console.error("Error en gestión de asientos:", e);
                setError(e.message || "Error desconocido al cargar datos.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [tripId, navigate]);

    // --- FUNCIÓN CLAVE: Marcar/Desmarcar Asiento Presencial ---
    const toggleSeatOccupancy = async (seatNumber) => {
        const isOccupied = occupiedSeats.includes(seatNumber);
        
        if (isOccupied) {
            // DESMARCAR (DELETE)
            const { error: deleteError } = await client
                .from('tickets')
                .delete()
                .eq('viaje_id', tripId)
                .eq('numero_asiento', seatNumber);

            if (deleteError) {
                alert(`Error al desmarcar: ${deleteError.message}`);
                return;
            }
            setOccupiedSeats(occupiedSeats.filter(s => s !== seatNumber));
            
        } else {
            // MARCAR (INSERT)
            if (!userId) {
                alert("Error: ID de administrador no encontrado. Por favor, recarga la página.");
                return;
            }
            const { error: insertError } = await client
                .from('tickets')
                .insert({
                    // 🚩 CORRECCIÓN APLICADA: Pasamos tripId directamente como string UUID.
                    viaje_id: tripId, 
                    
                    numero_asiento: seatNumber,
                    fecha_compra: new Date().toISOString(),
                    precio_pagado: tripDetails.precio, 
                    profile_id: userId, // Este es el UUID del administrador (Correcto)
                    estado: 'VENDIDO-PRESENCIAL' 
                });

            if (insertError) {
                alert(`Error al marcar: ${insertError.message}`);
                return;
            }
            setOccupiedSeats([...occupiedSeats, seatNumber]);
        }
    };

    // --- Renderizado del mapa de asientos ---
    const renderAdminSeatMap = () => {
        if (!tripDetails) return null;

        const totalSeats = tripDetails.asientos_totales;
        const seats = [];

        for (let i = 1; i <= totalSeats; i++) {
            const isOccupied = occupiedSeats.includes(i);
            
            seats.push(
                <div
                    key={i}
                    className={`admin-seat ${isOccupied ? 'occupied' : 'available'}`}
                    onClick={() => toggleSeatOccupancy(i)}
                >
                    {i}
                </div>
            );
        }
        return <div className="admin-seat-grid">{seats}</div>;
    };
    
    // --- Renderizado Principal ---
    if (isLoading) return <div className="loading-state">Cargando mapa de asientos...</div>;
    if (error) return <div className="error-message">Error: {error}</div>;

    return (
        <div className="admin-seat-management-page">
            <button className="back-btn" onClick={() => navigate('/admin/gestion')}>← Volver a Gestión de Viajes</button>

            <h2>Gestión de Asientos Presenciales</h2>
            <h3>
                Viaje: {tripDetails.origen.nombre} → {tripDetails.destino.nombre}
            </h3>

            <div className="seat-management-area">
                <div className="admin-legend">
                    <span className="available">Disponible (Clic para Vender)</span>
                    <span className="occupied">Vendido (Clic para Desmarcar)</span>
                </div>
                
                <div className="bus-diagram">
                    {renderAdminSeatMap()}
                </div>
            </div>
            
            <div className="info-bar">
                Asientos Ocupados: {occupiedSeats.length} / {tripDetails.asientos_totales}
            </div>
        </div>
    );
}

export default AdminSeatManagementPage;