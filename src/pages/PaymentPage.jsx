import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { client } from '../supabase/client'; 
import './PaymentPage.css'; 

function PaymentPage() {
    const location = useLocation();
    const navigate = useNavigate();
    
    // Extraer datos pasados desde SeatSelectionAndBilling
    // Nota: trip.id debe contener el UUID del viaje
    const { trip, seats, total } = location.state || {};
    
    // --- ESTADOS ---
    const [passengerData, setPassengerData] = useState({
        nombre: '',
        ci: '',
        email: ''
    });
    const [isProcessing, setIsProcessing] = useState(false);
    const [reservationSuccess, setReservationSuccess] = useState(null); 
    
    // --- EFECTO: Validación Inicial ---
    useEffect(() => {
        // Redirigir si no hay datos de viaje o asientos seleccionados
        if (!trip || !seats || seats.length === 0) {
            alert("Faltan datos de viaje o asientos seleccionados. Regresando a la selección.");
            navigate(-1); // Vuelve a la página anterior
        }
    }, [trip, seats, navigate]);

    // --- MANEJADORES DE FORMULARIO ---
    const handleChange = (e) => {
        setPassengerData({
            ...passengerData,
            [e.target.name]: e.target.value
        });
    };

    // --- FUNCIONES DE BASE DE DATOS Y RESERVA ---
    const handleFinalReservation = async (e) => {
        e.preventDefault();
        
        // 1. CRÍTICA: Validar si trip.id existe y asignarlo a una variable segura
        const tripId = trip?.id; 
        if (!trip || seats.length === 0 || !tripId) {
            console.error("Reserva fallida. Datos faltantes:", { trip: trip, seats: seats, tripId: tripId });
            alert("Faltan datos críticos (Viaje ID o Asientos) para completar la reserva. Intenta de nuevo.");
            navigate(-1); 
            return;
        }

        setIsProcessing(true);

        try {
            // 2. Obtener el UUID del perfil del usuario logueado (para RLS)
            const { data: { user } } = await client.auth.getUser();
            
            // CRÍTICA RLS: Verificar que el ID del usuario existe
            if (!user || !user.id) {
                alert("Debes iniciar sesión para completar la compra. Por favor, inicia sesión y vuelve a intentar.");
                navigate('/login');
                return;
            }
            
            // Debugging (revisar en consola si falla)
            console.log("ID de Usuario (profile_id):", user.id); 
            console.log("ID de Viaje (viaje_id):", tripId); 

            // 3. Preparar los datos de los tickets
            const ticketsToInsert = seats.map(seatNumber => ({
                viaje_id: tripId, // ¡USAMOS EL ID VERIFICADO!
                numero_asiento: seatNumber,
                precio_pagado: trip.precio,
                nombre_pasajero: passengerData.nombre,
                ci_pasajero: passengerData.ci,
                email_pasajero: passengerData.email,
                profile_id: user.id, // UUID del usuario que realiza la compra
                estado: 'VENDIDO_ONLINE' // Estado para tickets comprados por el cliente
            }));

            // 4. Insertar todos los tickets en la base de datos
            const { error: insertError } = await client
                .from('tickets')
                .insert(ticketsToInsert);

            if (insertError) {
                // Esto capturará el error RLS si profile_id fuera nulo y el error de conflicto de asiento
                throw new Error(`Error al insertar tickets: ${insertError.message}`);
            }

            // 5. Generar el reporte de éxito
            generateReport();

        } catch (e) {
            console.error("Error en la reserva:", e);
            alert(`Fallo en la reserva. Un asiento podría haberse ocupado o hay un problema de datos: ${e.message}`);
        } finally {
            setIsProcessing(false);
        }
    };
    
    // --- GENERACIÓN DEL REPORTE PARA TERMINAL ---
    const generateReport = () => {
        // Extraer solo la parte del nombre del departamento si está anidado
        const origen = trip.origen_terminal?.nombre || 'Desconocido';
        const destino = trip.destino_terminal?.nombre || 'Desconocido';
        const servicio = trip.tipo_bus?.nombre_servicio || 'N/A';
        const seatsList = seats.sort((a,b)=>a-b).join(', ');
        
        const report = `
            =============================================
                COMPRA EXITOSA (TRANS COPACABANA BUS) 
            =============================================
            RUTA: ${origen} -> ${destino}
            SERVICIO: ${servicio}
            FECHA/HORA: ${trip.fecha_salida} | ${trip.hora_salida}
            ---------------------------------------------
            DATOS DEL PASAJERO:
            Nombre: ${passengerData.nombre}
            CI: ${passengerData.ci}
            Correo: ${passengerData.email}
            ---------------------------------------------
            DETALLES DE LA COMPRA:
            Asientos Comprados: ${seats.length}
            Números de Asiento: ${seatsList}
            Precio Unitario: Bs.${(trip.precio || 0).toFixed(2)}
            ---------------------------------------------
            TOTAL A PAGAR: Bs.${total.toFixed(2)}
            =============================================
                        
                *** Gracias por viajar con nosotros ***
                        
        `;
        
        // Guardar el reporte para mostrarlo en pantalla
        setReservationSuccess(report);
        
        // Opcional: Mostrar en consola para fácil copiado/impresión en terminal
        console.log(report);
    };

    // --- Renderizado Condicional ---
    
    if (reservationSuccess) {
        return (
            <div className="payment-confirmation-page">
                <h2>¡Reserva Completada con Éxito!</h2>
                <p>Tu compra ha sido procesada y los asientos han sido reservados. Guarda esta información.</p>
                <div className="report-box">
                    <pre>{reservationSuccess}</pre>
                </div>
                <button onClick={() => navigate('/')} className="back-home-btn">
                    Volver a Inicio
                </button>
            </div>
        );
    }

    // Asegurarse de que trip está cargado antes de renderizar
    if (!trip) {
        return <div className="loading-state">Cargando detalles de pago...</div>;
    }

    // Muestra el formulario de pago
    return (
        <div className="payment-page">
            <header className="payment-header">
                <h2>Confirma tus Datos y Procede al Pago</h2>
                <p className="route-summary">{trip.origen_terminal?.nombre} → {trip.destino_terminal?.nombre}</p>
            </header>
            
            <div className="payment-content-grid">
                
                {/* --- SECCIÓN 1: DETALLES DE LA COMPRA --- */}
                <div className="purchase-summary-card">
                    <h3>Detalles del Viaje</h3>
                    <p><strong>Asientos:</strong> {seats.length} ({seats.sort((a,b)=>a-b).join(', ')})</p>
                    <p><strong>Servicio:</strong> {trip.tipo_bus?.nombre_servicio}</p>
                    <p><strong>Salida:</strong> {trip.fecha_salida} a las {trip.hora_salida}</p>
                    <p><strong>Precio Unitario:</strong> Bs.{trip.precio.toFixed(2)}</p>
                    <div className="final-total-line">
                        <span>TOTAL FINAL:</span>
                        <span>Bs.{total.toFixed(2)}</span>
                    </div>
                </div>

                {/* --- SECCIÓN 2: FORMULARIO DE PASAJERO --- */}
                <form className="passenger-data-form" onSubmit={handleFinalReservation}>
                    <h3>Datos del Pasajero</h3>
                    <input
                        type="text"
                        name="nombre"
                        placeholder="Nombre Completo del Pasajero"
                        value={passengerData.nombre}
                        onChange={handleChange}
                        required
                    />
                    <input
                        type="text"
                        name="ci"
                        placeholder="Cédula de Identidad (CI)"
                        value={passengerData.ci}
                        onChange={handleChange}
                        required
                    />
                    <input
                        type="email"
                        name="email"
                        placeholder="Correo Electrónico (para confirmación)"
                        value={passengerData.email}
                        onChange={handleChange}
                        required
                    />
                    
                    {/* Botón de Pago (simulado) */}
                    <button 
                        type="submit" 
                        className="final-pay-btn"
                        disabled={isProcessing || !passengerData.nombre || !passengerData.ci || !passengerData.email}
                    >
                        {isProcessing ? 'Procesando Pago...' : `Confirmar Compra (Pagar Bs.${total.toFixed(2)})`}
                    </button>
                    <p className="payment-note">
                        *Nota: Esta simulación insertará la reserva directamente en la base de datos (Supabase).
                    </p>
                </form>
            </div>
        </div>
    );
}

export default PaymentPage;