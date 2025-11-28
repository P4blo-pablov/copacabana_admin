import { useState, useEffect } from 'react';
import { client } from '../supabase/client';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AvailableTrips from '../components/AvailableTrips.jsx'; 
import BookingForm from '../components/BookingForm.jsx'; 
import './BookingPage.css'; 

function BookingPage() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    
    // --- ESTADOS ---
    const [trips, setTrips] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [departamentos, setDepartamentos] = useState([]);
    const [error, setError] = useState(null);

    // --- CARGA INICIAL DE DEPARTAMENTOS ---
    useEffect(() => {
        const fetchDepartamentos = async () => {
            setError(null);
            const { data, error } = await client
                .from("Deptos")
                .select("id, nombre")
                .order("nombre", { ascending: true });

            if (error) {
                console.error("Error al obtener departamentos:", error);
                setError("Error al cargar datos de ubicación.");
            } else {
                setDepartamentos(data);
            }
        };
        fetchDepartamentos();
    }, []);

    // --- FUNCIÓN DE BÚSQUEDA Y CÁLCULO DE DISPONIBILIDAD ---
    const fetchTrips = async (origenId, destinoId, fecha) => {
        setIsLoading(true);
        setError(null);

        // 1. Validar parámetros (opcional pero recomendado)
        if (!origenId || !destinoId || !fecha) {
            setTrips([]);
            setIsLoading(false);
            return;
        }

        // 2. Ejecutar la consulta con el conteo de tickets
        // 🚩 CORRECCIÓN APLICADA: Cambiamos tickets(count) por tickets(numero_asiento)
        const { data: dataTrips, error: tripsError } = await client
            .from('viajes')
            .select(`
                id, asientos_totales, precio, fecha_salida, hora_salida,
                origen:origen_terminal_id(nombre, nombre_terminal),
                destino:destino_terminal_id(nombre, nombre_terminal),
                tipo_bus:tipo_bus_id(nombre_servicio),
                tickets(numero_asiento) 
            `)
            // Aplicar filtros de búsqueda
            .eq('origen_terminal_id', origenId)
            .eq('destino_terminal_id', destinoId)
            .eq('fecha_salida', fecha)
            .order('hora_salida', { ascending: true });

        if (tripsError) {
            console.error('Error al obtener viajes:', tripsError.message);
            setError("Error al cargar viajes. Intenta de nuevo.");
            setTrips([]);
        } else {
            // 3. Procesar datos: Calcular la disponibilidad real
            const tripsWithAvailability = dataTrips.map(trip => {
                // Ahora trip.tickets será un array de objetos (e.g., [{numero_asiento: 5}, ...])
                // La longitud del array es el número real de asientos vendidos.
                const soldSeats = trip.tickets ? trip.tickets.length : 0; 
                
                return {
                    ...trip,
                    sold_seats: soldSeats,
                    available_seats: trip.asientos_totales - soldSeats 
                };
            });
            
            setTrips(tripsWithAvailability);
        }
        setIsLoading(false);
    };

    // --- MANEJADOR DE ENVÍO DE FORMULARIO ---
    const handleSearch = (formData) => {
        // Actualizar URL y disparar la búsqueda
        setSearchParams({
            origen: formData.origen_terminal_id,
            destino: formData.destino_terminal_id,
            fecha: formData.fecha_salida
        });
        fetchTrips(
            formData.origen_terminal_id, 
            formData.destino_terminal_id, 
            formData.fecha_salida
        );
    };

    // --- EFECTO DE CÓDIGO INICIAL (si hay parámetros en la URL) ---
    useEffect(() => {
        const origen = searchParams.get('origen');
        const destino = searchParams.get('destino');
        const fecha = searchParams.get('fecha');
        
        if (origen && destino && fecha) {
            fetchTrips(origen, destino, fecha);
        }
    }, [searchParams]); // Se ejecuta si cambian los parámetros de la URL

    // --- RENDERIZADO ---
    return (
        <div className="booking-page-container">
            <BookingForm 
                departamentos={departamentos} 
                onSearch={handleSearch} 
                initialValues={{ 
                    origen_terminal_id: searchParams.get('origen') || '',
                    destino_terminal_id: searchParams.get('destino') || '',
                    fecha_salida: searchParams.get('fecha') || ''
                }}
            />

            <hr/>
            <AvailableTrips 
                trips={trips} 
                isLoading={isLoading} 
                error={error} 
                navigate={navigate} 
            />
        </div>
    );
}

export default BookingPage;