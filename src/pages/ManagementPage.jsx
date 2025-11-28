import { useState, useEffect } from 'react';
import { client } from '../supabase/client';
import { useNavigate } from 'react-router-dom';
import './ManagementPage.css'; 

function ManagementPage() {
    const navigate = useNavigate();
    
    // Estados para datos de referencia
    const [departamentos, setDepartamentos] = useState([]);
    const [tiposBus, setTiposBus] = useState([]);
    
    // Estados para la gestión de viajes
    const [trips, setTrips] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Estado del formulario de nuevo viaje (ahora usa IDs)
    const [newTrip, setNewTrip] = useState({ 
        origen_terminal_id: '', 
        destino_terminal_id: '', 
        tipo_bus_id: '',
        fecha_salida: '', 
        hora_salida: '', 
        precio: ''
    });
    
    // --- FUNCIONES DE SEGURIDAD Y NAVEGACIÓN ---
    const handleLogout = async () => {
        try {
            await client.auth.signOut();
            window.location.replace("/login"); 
        } catch (error) {
            console.error("Error al cerrar sesión:", error);
            window.location.replace("/login"); 
        }
    };
    
    // (handleGoHome se mantiene igual)
    const handleGoHome = () => {
        navigate('/');
    };

    // --- LECTURA DE DATOS DE REFERENCIA ---
    const fetchBusTypes = async () => {
        const { data, error } = await client.from('Tipo_Bus').select('*, capacidad_total');
        if (error) console.error('Error al obtener tipos de bus:', error.message);
        else setTiposBus(data);
    };

    const fetchDepartamentos = async () => {
        const { data, error } = await client.from('Deptos').select('*').order('nombre', { ascending: true });
        if (error) console.error('Error al obtener departamentos:', error.message);
        else setDepartamentos(data);
    };

    // --- LECTURA DE VIAJES (READ) con CONTEO DE ASIENTOS ---
    const fetchTrips = async () => {
        setLoading(true);
        const { data: dataTrips, error: tripsError } = await client
            .from('viajes')
            .select(`
                *,
                origen_terminal:origen_terminal_id (nombre, nombre_terminal),
                destino_terminal:destino_terminal_id (nombre, nombre_terminal),
                tipo_bus:tipo_bus_id (nombre_servicio),
                tickets(numero_asiento) 
            `)
            .order('fecha_salida', { ascending: true });

        if (tripsError) {
            console.error('Error al obtener viajes:', tripsError.message);
        } else {
            // 🚩 AJUSTE 2: Mapear para calcular la disponibilidad real
            const tripsWithAvailability = dataTrips.map(trip => {
                // Contar los tickets vendidos (length del array 'tickets')
                const soldSeats = trip.tickets ? trip.tickets.length : 0;
                
                return {
                    ...trip,
                    // Reemplazamos 'asientos_disponibles' de la DB por el cálculo en tiempo real
                    available_seats: trip.asientos_totales - soldSeats
                };
            });
            
            setTrips(tripsWithAvailability);
        }
        setLoading(false);
    };

    // --- CARGA INICIAL DE TODOS LOS DATOS ---
    useEffect(() => {
        fetchTrips();
        fetchBusTypes();
        fetchDepartamentos();
    }, []);

    // --- CREACIÓN DE VIAJE (CREATE) ---
    // (Esta función se mantiene igual, ya que no cambia la lógica de conteo, solo la lectura)
    const handleCreateTrip = async (e) => {
        e.preventDefault();
        
        const busSeleccionado = tiposBus.find(bus => 
            bus.id === parseInt(newTrip.tipo_bus_id)
        );
        
        if (!busSeleccionado) {
            alert("Por favor, selecciona un tipo de bus válido.");
            return;
        }

        const capacidad = busSeleccionado.capacidad_total;

        const tripToInsert = {
            origen_terminal_id: parseInt(newTrip.origen_terminal_id),
            destino_terminal_id: parseInt(newTrip.destino_terminal_id),
            tipo_bus_id: parseInt(newTrip.tipo_bus_id),
            
            fecha_salida: newTrip.fecha_salida,
            hora_salida: newTrip.hora_salida,
            precio: parseFloat(newTrip.precio),
            
            asientos_totales: capacidad,
            asientos_disponibles: capacidad // Valor inicial, no usado en la lectura
        };

        const { data: newTripData, error } = await client
            .from('viajes')
            .insert([tripToInsert])
            .select(`
                *,
                origen_terminal:origen_terminal_id (nombre, nombre_terminal),
                destino_terminal:destino_terminal_id (nombre, nombre_terminal),
                tipo_bus:tipo_bus_id (nombre_servicio),
                tickets(numero_asiento) // Lo incluimos aquí también para el nuevo viaje
            `);

        if (error) {
            alert(`Error al crear viaje: ${error.message}`);
        } else {
            alert('Viaje creado con éxito.');
            
            // Calculamos disponibilidad del nuevo viaje antes de agregarlo al estado
            const trip = newTripData[0];
            const soldSeats = trip.tickets ? trip.tickets.length : 0;
            const newTripWithAvailability = { 
                ...trip, 
                available_seats: trip.asientos_totales - soldSeats 
            };
            
            setTrips([...trips, newTripWithAvailability]); 
            setNewTrip({ origen_terminal_id: '', destino_terminal_id: '', tipo_bus_id: '', 
                         fecha_salida: '', hora_salida: '', precio: '' });
        }
    };
    
    // --- ELIMINACIÓN DE VIAJE (DELETE) ---
    // (Se mantiene igual)
    const handleDeleteTrip = async (tripId) => {
        if (!window.confirm("¿Estás seguro de que quieres eliminar este viaje?")) return;

        const { error } = await client
            .from('viajes')
            .delete()
            .eq('id', tripId);

        if (error) {
            alert(`Error al eliminar: ${error.message}`);
        } else {
            alert('Viaje eliminado con éxito.');
            setTrips(trips.filter(trip => trip.id !== tripId));
        }
    };

    if (loading || departamentos.length === 0 || tiposBus.length === 0) return <div>Cargando datos de gestión...</div>;

    // Renderizado (JSX)
    return (
        <div className="management-container">
            <nav className="admin-navbar">
                <h1 className="admin-title">Panel de Administración de LOCOTOS</h1>
                <div className="admin-actions">
                    <button className="nav-btn logout-btn" onClick={handleLogout}>
                        Cerrar Sesión
                    </button>
                </div>
            </nav>
            
            <h1>Gestión de Viajes</h1>
            
            <section className="create-trip-form">
                <h2>Crear Nuevo Viaje</h2>
                <form onSubmit={handleCreateTrip}>
                    {/* Controles del formulario (Origen, Destino, Bus, Precio, Fecha, Hora) */}
                    <select required
                        value={newTrip.origen_terminal_id} 
                        onChange={e => setNewTrip({...newTrip, origen_terminal_id: e.target.value})}
                    >
                        <option value="">Seleccionar Origen</option>
                        {departamentos.map(depto => (
                            <option key={`origen-${depto.id}`} value={depto.id}>
                                {depto.nombre} ({depto.nombre_terminal})
                            </option>
                        ))}
                    </select>

                    <select required
                        value={newTrip.destino_terminal_id} 
                        onChange={e => setNewTrip({...newTrip, destino_terminal_id: e.target.value})}
                    >
                        <option value="">Seleccionar Destino</option>
                        {departamentos.map(depto => (
                            <option key={`destino-${depto.id}`} value={depto.id}>
                                {depto.nombre} ({depto.nombre_terminal})
                            </option>
                        ))}
                    </select>
                    
                    <select required
                        value={newTrip.tipo_bus_id} 
                        onChange={e => setNewTrip({...newTrip, tipo_bus_id: e.target.value})}
                    >
                        <option value="">Seleccionar Tipo de Bus</option>
                        {tiposBus.map(bus => (
                            <option key={`bus-${bus.id}`} value={bus.id}>
                                {bus.nombre_servicio} (Cap: {bus.capacidad_total})
                            </option>
                        ))}
                    </select>

                    <input type="number" placeholder="Precio (Bs.)" step="10" required
                        value={newTrip.precio} onChange={e => setNewTrip({...newTrip, precio: e.target.value})} />

                    <label>Fecha de Salida:</label>
                    <input type="date" required
                        value={newTrip.fecha_salida} onChange={e => setNewTrip({...newTrip, fecha_salida: e.target.value})} />
                    
                    <label>Hora de Salida:</label>
                    <input type="time" required
                        value={newTrip.hora_salida} onChange={e => setNewTrip({...newTrip, hora_salida: e.target.value})} />
                    
                    <button type="submit">Crear Viaje</button>
                </form>
            </section>
            
            <hr/>
            
            <section className="trips-list">
                <h2> Viajes Existentes ({trips.length})</h2>
                {trips.length === 0 ? (
                    <p>No hay viajes disponibles.</p>
                ) : (
                    <div className="trips-grid">
                        {trips.map(trip => (
                            <div key={trip.id} className="trip-card">
                                {/* MUESTRA NOMBRES DEL JOIN */}
                                <h3>{trip.origen_terminal.nombre} → {trip.destino_terminal.nombre}</h3>
                                <p>Servicio: {trip.tipo_bus.nombre_servicio}</p>
                                <p>Salida: {trip.fecha_salida} a las {trip.hora_salida} </p>
                                <p>Precio: Bs.{trip.precio} </p>
                                
                                {/* 🚩 AJUSTE 3: Usamos la propiedad 'available_seats' calculada */}
                                <p>Asientos: {trip.available_seats} / {trip.asientos_totales}</p> 
                                
                                <div className="card-actions">
                                    <button className="manage-seats-btn" onClick={() => navigate(`/admin/gestion-asientos/${trip.id}`)}>
                                        Gestionar Asientos
                                    </button>
                                    <button className="edit-btn">Editar</button> 
                                    <button className="delete-btn" onClick={() => handleDeleteTrip(trip.id)}>Eliminar</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}

export default ManagementPage;