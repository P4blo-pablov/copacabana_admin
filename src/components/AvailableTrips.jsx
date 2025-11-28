import { useNavigate } from 'react-router-dom';
import './AvailableTrips.css'; 
// El componente ahora recibe los viajes (ya filtrados y con JOINS) como un prop.
function AvailableTrips({ trips }) {

    const navigate = useNavigate();

    // Función para manejar la acción de "Comprar Pasaje"
    const handleBuyTicket = (tripId) => {
        navigate(`/select-seats/${tripId}`);
    };

    // Manejo de estado vacío (o nulo)
    if (!trips || trips.length === 0) {
        return null; 
    }

    return (
        <div className="available-trips-container">
            <h2>Viajes Disponibles</h2>
            <p>Selecciona la mejor opción para tu viaje.</p>
            
            <div className="trips-grid-client">
            {trips.map(trip => (
                <div key={trip.id} className="trip-card-client">
                    
                    {/* 💡 Muestra Origen y Destino usando el JOIN (origen_terminal/destino_terminal) */}
                    <h3 className="trip-route">
                        {/* Asumiendo que el JOIN devuelve un objeto anidado 'origen' y 'destino' */}
                        {trip.origen?.nombre || 'Origen Desconocido'} → 
                        {trip.destino?.nombre || 'Destino Desconocido'}
                    </h3>
                    
                    <div className="trip-details">
                        {/* 🚩 Muestra la hora de salida que ya viene en el objeto 'trip' */}
                        <p>
                            Salida: {trip.fecha_salida} a las {trip.hora_salida}
                        </p>
                        
                        {/* 💡 Muestra el nombre del servicio usando el JOIN (tipo_bus) */}
                        <p>
                            Servicio: {trip.tipo_bus?.nombre_servicio || 'Servicio Desconocido'}
                        </p>

                        {/* 🚩 CORRECCIÓN APLICADA: Usamos 'trip' en lugar de 'ttrip' y 'rip' */}
                        <p>
                            Asientos Libres: {trip.available_seats} / {trip.asientos_totales}
                        </p>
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
        </div>
    );
}

export default AvailableTrips;