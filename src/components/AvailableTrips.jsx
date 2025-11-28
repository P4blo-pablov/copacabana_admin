
import { useState, useEffect } from 'react';
import { client } from '../supabase/client';
// Asumo que tienes un archivo CSS para el componente
import './AvailableTrips.css'; 

function AvailableTrips() {
    const [trips, setTrips] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchTrips = async () => {
        setLoading(true);
        // Hacemos JOIN (Referencia) para obtener los nombres de Origen/Destino y el Tipo de Bus
        const { data, error } = await client
            .from('viajes')
            .select('id, precio');
           /* .select(`
                *,
                origen_terminal:origen_terminal_id (nombre, nombre_terminal),
                destino_terminal:destino_terminal_id (nombre, nombre_terminal),
                tipo_bus:tipo_bus_id (nombre_servicio)
            `)
            .filter('asientos_disponibles', 'gt', 0) // Solo viajes con asientos disponibles
            .order('fecha_salida', { ascending: true });*/

        if (error) {
            console.error('Error al obtener viajes:', error.message);
            // Mostrar un mensaje amigable al usuario
            alert('Error al cargar viajes. Intente de nuevo más tarde.');
        } else {
            setTrips(data);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchTrips();
    }, []);
    
    // Función para manejar la compra (solo un placeholder por ahora)
    const handleBuyTicket = (tripId) => {
        // Lógica de navegación a la página de selección de asientos/reserva
        // navigate(`/booking/${tripId}`); 
        alert(`¡Iniciando compra para el viaje ID: ${tripId}!`);
    };

    if (loading) {
        return <div className="trips-loading">Cargando viajes disponibles...</div>;
    }

    return (
        <div className="available-trips-container">
            <h2>🚌 Viajes Disponibles</h2>
            <p>Selecciona la mejor opción para tu viaje.</p>
            
            {trips.length === 0 ? (
                <div className="no-trips">
                    No hay viajes disponibles en este momento.
                </div>
            ) : (
                
                <div className="trips-grid-client">
                {trips.map(trip => (
                    <div key={trip.id} className="trip-card-client">
                        
                        {/* 🚨 CORRECCIÓN: USAR EL ENCADENAMIENTO OPCIONAL (?. ) 🚨 */}
                        <h3 className="trip-route">
                            {trip.origen_terminal?.nombre || 'Origen Desconocido'} → 
                            {trip.destino_terminal?.nombre || 'Destino Desconocido'}
                        </h3>
                        
                        <div className="trip-details">
                            <p>Salida: {trip.fecha_salida} a las {trip.hora_salida}</p>
                            
                            {/* 🚨 CORRECCIÓN AQUÍ TAMBIÉN 🚨 */}
                            <p>Servicio: {trip.tipo_bus?.nombre_servicio || 'Servicio Desconocido'}</p>
                            
                            <p>Asientos Libres: {trip.asientos_disponibles} / {trip.asientos_totales}</p>
                        </div>


                            {/* --- FOOTER / ACCIÓN --- */}
                            <div className="trip-footer">
                                <span className="trip-price">Bs.{trip.precio}</span>
                                <button 
                                    className="buy-btn"
                                    onClick={() => handleBuyTicket(trip.id)}
                                >
                                    Comprar Pasaje
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default AvailableTrips;