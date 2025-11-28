import { useState, useEffect, useCallback } from 'react'; // 👈 FIX 1: Importar useCallback
import { client } from '../supabase/client'; 
import BookingForm from '../components/BookingForm'; 
import AvailableTrips from '../components/AvailableTrips'; 
import './BookingPage.css';

function BookingPage() {
    // --- ESTADOS ---
    const [searchParams, setSearchParams] = useState(null);
    const [trips, setTrips] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [departamentos, setDepartamentos] = useState([]); 
    const [error, setError] = useState(null);
    
    // Carga departamentos de supa 
    useEffect(() => {
        const fetchDepartamentos = async () => {
            setError(null);
            
            const { data, error } = await client
                .from("Deptos") 
                .select("id, nombre") 
                .order("nombre", { ascending: true });

            if (error) {
                console.error("Error al cargar departamentos:", error);
                setError("Error al cargar la lista de destinos.");
            } else {
                setDepartamentos(data);
            }
        };

        fetchDepartamentos();
    }, []); // Se ejecuta solo una vez al montar

    // Función auxiliar para obtener ID departamento por su nombre
    const getDeptoIdByName = (nombre) => {
        const depto = departamentos.find(d => d.nombre === nombre);
        return depto ? depto.id : null;
    };
    
    // --- FUNCIÓN DE BÚSQUEDA DE VIAJES (Ahora estable y sin duplicados) ---
    // 👈 FIX 1: Usamos useCallback para que la función sea estable
    const handleSearch = useCallback(async (params) => {
        // 1. OBTENER LOS IDs a partir de los NOMBRES que vienen del formulario
        const origenId = getDeptoIdByName(params.origen);
        const destinoId = getDeptoIdByName(params.destino);

        if (!origenId || !destinoId || params.origen === params.destino) {
            alert(params.origen === params.destino ? "El origen y el destino no pueden ser el mismo." : "Selección de origen/destino inválida.");
            return;
        }

        setSearchParams(params);
        setTrips([]);
        setError(null);
        setIsLoading(true);

        try {
            // 👈 FIX 2: Consulta limpia, usamos el cliente.from() una sola vez.
            const { data: viajes, error: viajesError } = await client
                .from('viajes')
                .select(`
                    *,
                    origen_terminal:origen_terminal_id (nombre, nombre_terminal),
                    destino_terminal:destino_terminal_id (nombre, nombre_terminal),
                    tipo_bus:tipo_bus_id (nombre_servicio)
                `)
                // USAMOS LOS IDs FILTRAR
                .eq('origen_terminal_id', origenId)
                .eq('destino_terminal_id', destinoId)
                .eq('fecha_salida', params.fecha) // Debe estar en formato YYYY-MM-DD
                .filter('asientos_disponibles', 'gt', 0) 
                .order('hora_salida', { ascending: true });

            if (viajesError) {
                console.error("Error al buscar viajes:", viajesError);
                setError("Ocurrió un error al buscar los viajes.");
            } else {
                setTrips(viajes);
            }
        } catch (e) {
            console.error("Error inesperado en handleSearch:", e);
            setError("Error inesperado en la búsqueda.");
        } finally {
            setIsLoading(false);
        }
    }, [departamentos]); // 👈 Dependencia necesaria para que use getDeptoIdByName

    return (
        
        <div className="booking-page">
            {/* 1. Formulario de Búsqueda */}
            {error && <p className="error-message">Error: {error}</p>}
            
            {departamentos.length > 0 ? (
                <BookingForm 
                    ciudades={departamentos} //Usamos datos de Supabase
                    onSearch={handleSearch} 
                />
            ) : (
                !error && <p className="loading-message">Cargando destinos...</p>
            )}

            {/* 2. Sección de Resultados */}
            <div className="results-section">
                {isLoading && (
                    <p className="loading-message">Buscando viajes disponibles...</p>
                )}

                {!isLoading && searchParams && trips.length === 0 && (
                    <p className="no-results-message">
                        Lo sentimos, no se encontraron viajes de **{searchParams.origen}** a **{searchParams.destino}** para la fecha seleccionada.
                    </p>
                )}

                {!isLoading && trips.length > 0 && searchParams && (
                    <>
                        <h3>Viajes de {searchParams.origen} a {searchParams.destino}</h3>
                        <AvailableTrips trips={trips} />
                    </>
                )}

                {!searchParams && !isLoading && (
                    <p className="initial-message"> Se parte de esta gran familia</p>
                )}
            </div>
        </div>
    );
}

export default BookingPage;