import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom'; 
import './SeatSelectionAndBilling.css';
import { FaBus, FaRegUserCircle, FaCreditCard, FaChair } from 'react-icons/fa';
import { client } from '../supabase/client'; 

function SeatSelectionAndBilling() {
    const location = useLocation();
    const navigate = useNavigate();
    const { tripId } = useParams(); 
    
    // El 'selectedTrip' inicial viene del estado de la navegación
    const initialTripData = location.state?.trip;

    const [selectedTrip, setSelectedTrip] = useState(initialTripData);
    const [isLoading, setIsLoading] = useState(!initialTripData);
    const [selectedSeats, setSelectedSeats] = useState([]);
    
    // La lista de asientos ocupados se carga desde la DB
    const [occupiedSeats, setOccupiedSeats] = useState([]); 
    
    // Simulación del layout del bus (usa números/cadenas que representen tu bus)
    const seatLayout = [
        ['1A', '1B', 'pasillo', '1C', '1D'],
        ['2A', '2B', 'pasillo', '2C', '2D'],
        ['3A', '3B', 'pasillo', '3C', '3D'],
        // Añade más filas según la configuración de tu bus
    ];
    
    // Estado para la factura y datos del pasajero
    const [passengerData, setPassengerData] = useState({
        nombreCompleto: '',
        ci: '',
        telefono: '',
        email: '',
        cantidadAsientos: 1, 
    });
    
    // CLAVE: Carga los datos completos y los asientos ocupados de la tabla 'rutas'
    useEffect(() => {
        const fetchTripData = async () => {
            if (tripId) {
                const { data, error } = await client
                    .from('Rutas') //TABLA REAL
                    .select('*')
                    .eq('id', tripId)
                    .single();

                if (error || !data) {
                    console.error("Error al cargar datos del viaje:", error);
                    alert("Error: No se encontró el viaje. Volviendo a la búsqueda.");
                    navigate('/');
                    return;
                }
                
                // Actualiza el estado con los datos frescos de la DB
                setSelectedTrip(data);
                // Inicializa los asientos ocupados desde la DB (debe ser un array en Supabase)
                setOccupiedSeats(data.asientos_ocupados || []); 
                setIsLoading(false);
            }
        };

        if (!initialTripData && tripId) {
            fetchTripData();
        } else if (initialTripData) {
            // Si los datos vinieron por state, inicializa los ocupados desde ahí
            setOccupiedSeats(initialTripData.asientos_ocupados || []); 
            setIsLoading(false);
        } else {
             navigate('/');
        }
    }, [tripId, initialTripData, navigate]);

    // Función para manejar la selección de un asiento
    const handleSeatClick = (seatNumber) => {
        const isOccupied = occupiedSeats.includes(seatNumber);
        
        if (isOccupied) return; // No se puede seleccionar un asiento ocupado

        if (selectedSeats.includes(seatNumber)) {
            setSelectedSeats(selectedSeats.filter(s => s !== seatNumber));
        } else if (selectedSeats.length < passengerData.cantidadAsientos) {
            setSelectedSeats([...selectedSeats, seatNumber]);
        } else {
            alert(`Solo puedes seleccionar ${passengerData.cantidadAsientos} asientos.`);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        if (name === 'cantidadAsientos') {
            const num = parseInt(value);
            if (num < 1 || isNaN(num)) return;
            if (num < selectedSeats.length) {
                 setSelectedSeats(selectedSeats.slice(0, num));
            }
        }
        setPassengerData({ ...passengerData, [name]: value });
    };

    // CLAVE: Función de Factura y Pago con nombres de tabla ajustados
    const handleGenerateInvoice = async (e) => {
        e.preventDefault();
        
        if (selectedSeats.length === 0) {
            alert("Por favor, selecciona al menos un asiento.");
            return;
        }

        const totalPagar = selectedSeats.length * selectedTrip.precio;
        
        try {
                // 1. REGISTRAR LA RESERVA/FACTURA EN LA NUEVA TABLA 'reservas'
                const user = (await client.auth.getUser()).data.user;

                const { data: reservaData, error: reservaError } = await client
                    .from('Reservas') // TU TABLA DE FACTURACIÓN
                    .insert({
                        ruta_id: selectedTrip.id, // CLAVE: Usamos 'ruta_id'
                        //usuario_id: user.id, 
                        nombre_cliente: passengerData.nombreCompleto,
                        ci: passengerData.ci,
                        telefono: passengerData.telefono,
                        email_factura: passengerData.email,
                        asientos_reservados: selectedSeats, 
                        total: totalPagar,
                        estado: 'PENDIENTE_PAGO' 
                    })
                    .select(); 

                if (reservaError) throw new Error('Error al crear la reserva: ' + reservaError.message);
                
                // 2. ACTUALIZAR EL ESTADO DE LOS ASIENTOS EN LA TABLA 'rutas'
                const nuevosAsientosOcupados = [
                    ...occupiedSeats, // Ocupados actuales
                    ...selectedSeats // + Nuevos asientos
                ];

                const { error: updateError } = await client
                    .from('Rutas') // TU TABLA DE VIAJES
                    .update({ 
                        asientos_reservados: nuevosAsientosOcupados, // CLAVE: Columna ajustada
                        asientos_disponibles: selectedTrip.asientosDisponibles - selectedSeats.length
                    })
                    .eq('id', selectedTrip.id);

                    if (updateError) throw new Error('Error al actualizar asientos: ' + updateError.message);
                    
                    // CAMBIO CLAVE AQUÍ:
                    alert(`¡Reserva ID ${reservaData[0].id} creada! Redirigiendo a la pasarela de pago.`);
                    
                    // Redirigir a la nueva ruta, pasando los datos de la reserva
                    navigate('/payment', { state: { factura: reservaData[0] } });
                    // Fin del CAMBIO CLAVE

            } catch (error) {
            console.error('Error durante el proceso de reserva:', error);
            alert(`Fallo en la reserva. Revisa tu consola y permisos RLS.`);
        }
    };

    if (isLoading || !selectedTrip) return <div>Cargando detalles del viaje...</div>;

    return (
        <div className="billing-container">
            <h2><FaBus /> Detalles y Reserva de Asientos</h2>

            {/* Resumen del Viaje (Factura Pro-forma) */}
            <div className="trip-summary-card">
                <h3>Resumen del Viaje #{selectedTrip.id}</h3>
                <p><strong>Ruta:</strong> {selectedTrip.origen} → {selectedTrip.destino}</p>
                <p><strong>Salida:</strong> {selectedTrip.horaSalida} | **Llegada Estimada:** {selectedTrip.horaLlegada}</p>
                <p><strong>Servicio:</strong> {selectedTrip.servicio}</p>
                <p className="price"><strong>Costo por asiento:</strong> Bs. {selectedTrip.precio}</p>
                <p className="total">
                    <strong>Total a pagar:</strong> Bs. {selectedSeats.length * selectedTrip.precio}
                </p>
            </div>

            <form onSubmit={handleGenerateInvoice} className="billing-form">

                {/* Sección 1: Datos del Pasajero */}
                <div className="section-card">
                    <h4><FaRegUserCircle /> Información del Pasajero</h4>
                    <input name="nombreCompleto" placeholder="Nombre Completo" value={passengerData.nombreCompleta} onChange={handleInputChange} required />
                    <input name="ci" placeholder="C.I. / Documento" value={passengerData.ci} onChange={handleInputChange} required />
                    <input name="telefono" placeholder="Teléfono" value={passengerData.telefono} onChange={handleInputChange} required />
                    <input name="email" type="email" placeholder="Email (Para factura)" value={passengerData.email} onChange={handleInputChange} required />
                </div>

                {/* Sección 2: Selección de Asientos */}
                <div className="section-card seat-selection-section">
                    <h4><FaChair /> Selección de Asientos</h4>
                    <div className="seat-control">
                         <label htmlFor="cantidadAsientos">Asientos a reservar:</label>
                         <input 
                            type="number" 
                            id="cantidadAsientos"
                            name="cantidadAsientos" 
                            min="1"
                            value={passengerData.cantidadAsientos} 
                            onChange={handleInputChange} 
                            className="small-input"
                        />
                    </div>
                   
                    <div className="bus-layout">
                        {seatLayout.map((row, rowIndex) => (
                            <div key={rowIndex} className="seat-row">
                                {row.map((seat, seatIndex) => (
                                    <div 
                                        key={seatIndex} 
                                        className={`seat 
                                            ${seat === 'pasillo' ? 'aisle' : ''}
                                            ${occupiedSeats.includes(seat) ? 'occupied' : ''} // Usar occupiedSeats
                                            ${selectedSeats.includes(seat) ? 'selected' : ''}
                                        `}
                                        onClick={() => seat !== 'pasillo' && !occupiedSeats.includes(seat) && handleSeatClick(seat)}
                                    >
                                        {seat !== 'pasillo' && seat}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                     <p className="seat-legend">Asientos seleccionados: {selectedSeats.join(', ')}</p>
                </div>
                
                {/* Botón de Pago/Confirmación */}
                <button type="submit" className="confirm-payment-btn">
                    <FaCreditCard /> Generar Factura y Pagar
                </button>
            </form>
        </div>
    );
}

export default SeatSelectionAndBilling;