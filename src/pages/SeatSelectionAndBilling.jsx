import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { client } from '../supabase/client'; 
import './SeatSelectionAndBilling.css'; 

// --- Componente de Presentación de Asiento ---
const Seat = ({ seatNumber, isAvailable, isSelected, onClick }) => {
    let className = "seat";
    if (!isAvailable) {
        className += " occupied";
    } else if (isSelected) {
        className += " selected";
    } else {
        className += " available";
    }

    return (
        <div 
            className={className} 
            onClick={() => isAvailable && onClick(seatNumber)}
        >
            {seatNumber}
        </div>
    );
};
// 

// --- Componente Principal de Lógica y UI ---
function SeatSelectionAndBilling() {
    const { tripId } = useParams(); 
    const navigate = useNavigate();
    
    // --- ESTADOS ---
    const [tripData, setTripData] = useState(null);
    const [occupiedSeats, setOccupiedSeats] = useState([]); 
    const [selectedSeats, setSelectedSeats] = useState([]); 
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    // --- EFECTO: Cargar datos del viaje y asientos ocupados ---
    useEffect(() => {
        if (!tripId) {
            setError("ID de viaje no proporcionado.");
            setIsLoading(false);
            return;
        }

        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            
            try {
                // 1. Obtener detalles del viaje (¡SELECCIONANDO EL ID AHORA!)
                const { data: trip, error: tripError } = await client
                    .from('viajes')
                    .select(`
                        id, precio, asientos_totales, hora_salida, fecha_salida,
                        destino_terminal:destino_terminal_id(nombre),
                        origen_terminal:origen_terminal_id(nombre),
                        tipo_bus:tipo_bus_id(nombre_servicio) 
                    `) // <-- ¡CORRECCIÓN APLICADA: SELECCIONAR ID!
                    .eq('id', tripId)
                    .single();

                if (tripError || !trip) {
                    throw new Error("No se pudo cargar la información del viaje.");
                }
                setTripData(trip);
                
                // 2. Obtener asientos ocupados (Asumimos una tabla 'tickets' o 'reservas')
                const { data: tickets, error: ticketsError } = await client
                    .from('tickets') 
                    .select('numero_asiento')
                    .eq('viaje_id', tripId);
                    
                if (ticketsError) {
                    console.warn("Advertencia: Error al cargar asientos ocupados. Se asumen 0.");
                } 
                const seats = tickets ? tickets.map(t => t.numero_asiento) : [];
                setOccupiedSeats(seats);
                
            } catch (e) {
                console.error("Error al cargar datos de reserva:", e);
                setError(e.message || "Error desconocido al cargar datos.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [tripId]);

    // Lógica para seleccionar/deseleccionar un asiento
    const toggleSeat = (seatNumber) => {
        if (selectedSeats.includes(seatNumber)) {
            setSelectedSeats(selectedSeats.filter(s => s !== seatNumber));
        } else {
            // Se podría añadir aquí una restricción de máximo de asientos (ej: 5)
            setSelectedSeats([...selectedSeats, seatNumber]);
        }
    };
    
    // Generar el mapa de asientos
    const renderSeatMap = () => {
        if (!tripData) return null;

        const totalSeats = tripData.asientos_totales;
        const seats = [];

        // Esto genera una lista simple de asientos. El diseño de bus requiere CSS avanzado.
        for (let i = 1; i <= totalSeats; i++) {
            const isAvailable = !occupiedSeats.includes(i);
            const isSelected = selectedSeats.includes(i);
            
            seats.push(
                <Seat
                    key={i}
                    seatNumber={i}
                    isAvailable={isAvailable}
                    isSelected={isSelected}
                    onClick={toggleSeat}
                />
            );
        }

        return (
            <div className="seat-grid-container">
                <div className="seat-grid">{seats}</div>
            </div>
        );
    };
    
    // Función para proceder al pago
    const handleProceedToPayment = () => {
        if (selectedSeats.length === 0) {
            alert("Por favor, selecciona al menos un asiento.");
            return;
        }
        
        // La variable tripData ahora incluye el 'id' del viaje, ¡lo que resuelve el error!
        navigate('/payment', { 
            state: { 
                trip: tripData, 
                seats: selectedSeats,
                total: totalPrice
            } 
        });
    };
    
    // --- Renderizado de Estados ---
    if (isLoading) return <div className="loading-state">Cargando mapa de asientos...</div>;
    if (error) return <div className="error-message">Error: {error}</div>;
    if (!tripData) return <div className="not-found-message">Viaje no disponible.</div>;
    
    // Cálculo final
    const pricePerSeat = tripData.precio || 0;
    const totalPrice = pricePerSeat * selectedSeats.length;

    return (
        <div className="seat-selection-page">
            <header className="selection-header">
                <h2>{tripData.origen_terminal?.nombre} → {tripData.destino_terminal?.nombre}</h2>
                <p>Servicio: {tripData.tipo_bus?.nombre_servicio || 'Servicio Desconocido'} </p>
                <p>Fecha: {tripData.fecha_salida} | Salida: {tripData.hora_salida}</p>
                <p>Precio por asiento: Bs.{pricePerSeat.toFixed(2)}</p>
            </header>
            <div className="seat-layout-section">
                <h3>Elige tus Asientos</h3>
                <div className="seat-map-legend">
                    <span className="available">Disponible</span>
                    <span className="selected">Seleccionado</span>
                    <span className="occupied">Ocupado</span>
                </div>

                <div className="bus-diagram">
                    {renderSeatMap()}
                </div>
            </div>
            
            <footer className="billing-summary">
                <h3>Resumen de la Compra</h3>
                <p>Asientos: {selectedSeats.length} ({selectedSeats.sort((a,b)=>a-b).join(', ')})</p>
                <div className="total-box">
                    <span>Total a Pagar:</span>
                    <span>Bs.{totalPrice.toFixed(2)}</span>
                </div>
                
                <button 
                    className="proceder-pago-btn"
                    disabled={selectedSeats.length === 0}
                    onClick={handleProceedToPayment}
                >
                    Pagar y Reservar ({selectedSeats.length} asientos)
                </button>
            </footer>
        </div>
    );
}

export default SeatSelectionAndBilling;