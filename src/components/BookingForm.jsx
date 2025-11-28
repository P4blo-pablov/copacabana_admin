import React, { useState, useEffect } from 'react'; // Agregamos useEffect por si quieres usar initialValues
import './BookingForm.css'; 

// Importamos íconos 
import { FaBus, FaCalendarAlt, FaExchangeAlt } from 'react-icons/fa';

// 🚩 CORRECCIÓN 1: Cambiamos 'ciudades' por 'departamentos' para coincidir con BookingPage.jsx
// También incluimos initialValues si BookingPage los pasa.
const BookingForm = ({ departamentos, onSearch, initialValues }) => { 
    // Usamos useEffect para aplicar initialValues solo una vez al inicio
    const [origen, setOrigen] = useState(initialValues?.origen_terminal_id || '');
    const [destino, setDestino] = useState(initialValues?.destino_terminal_id || '');
    const [fecha, setFecha] = useState(initialValues?.fecha_salida || '');
    const [isRoundTrip, setIsRoundTrip] = useState(false);

    // ... (handleSwap y formatToSupabaseDate se mantienen iguales)

    const handleSwap = () => {
        setOrigen(destino);
        setDestino(origen);
    };

    // Función de utilidad para convertir a formato YYYY-MM-DD
    const formatToSupabaseDate = (dateString) => {
        // ... (Tu función de fecha se mantiene igual)
        if (dateString) {
            const parts = dateString.split(/[-\/]/);
            if (parts.length === 3) {
                if (parts[0].length !== 4) { 
                    const [day, month, year] = parts;
                    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                }
            }
        }
        return dateString;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        
        if (!origen || !destino || !fecha) {
            alert('Por favor, selecciona Origen, Destino y Fecha.');
            return;
        }

        const formattedFecha = formatToSupabaseDate(fecha);
        
        onSearch({ 
            origen_terminal_id: origen, 
            destino_terminal_id: destino, 
            fecha_salida: formattedFecha, 
            isRoundTrip 
        });
    };
    

    return (
        <div className="booking-form-container">
            <h2><FaBus /> Encuentra tu Viaje</h2>
            
            <form onSubmit={handleSubmit} className="booking-form">
                
                {/* 1. Selección de Trayecto (Se mantiene igual) */}
                <div className="trip-type-toggle">
                    <button 
                        type="button" 
                        className={`toggle-btn ${!isRoundTrip ? 'active' : ''}`}
                        onClick={() => setIsRoundTrip(false)}
                    >
                        Solo Ida
                    </button>
                    <button 
                        type="button" 
                        className={`toggle-btn ${isRoundTrip ? 'active' : ''}`}
                        onClick={() => setIsRoundTrip(true)}
                    >
                        Ida y Vuelta
                    </button>
                </div>
                
                {/* 2. Origen, Destino y Fecha */}
                <div className="input-group-row">
                    
                    {/* Origen */}
                    <div className="input-field">
                        <label htmlFor="origen">Origen</label>
                        <select 
                            id="origen"
                            value={origen} 
                            onChange={(e) => setOrigen(e.target.value)}
                            required
                        >
                            <option value="" disabled>Selecciona Origen</option>
                            {/* 🚩 CORRECCIÓN 2: Aplicar el encadenamiento opcional (?) */}
                            {departamentos?.map(ciudad => ( 
                                // Usar el ID como valor es más seguro para la búsqueda en BD
                                <option key={ciudad.id} value={ciudad.id}>{ciudad.nombre}</option>
                            ))}
                        </select>
                    </div>

                    <button type="button" className="swap-btn" onClick={handleSwap} aria-label="Intercambiar origen y destino">
                        <FaExchangeAlt />
                    </button>
                    
                    {/* Destino */}
                    <div className="input-field">
                        <label htmlFor="destino">Destino</label>
                        <select 
                            id="destino"
                            value={destino} 
                            onChange={(e) => setDestino(e.target.value)}
                            required
                        >
                            <option value="" disabled>Selecciona Destino</option>
                            {/* 🚩 CORRECCIÓN 2: Aplicar el encadenamiento opcional (?) */}
                            {departamentos?.map(ciudad => (
                                // Usar el ID como valor es más seguro para la búsqueda en BD
                                <option key={ciudad.id} value={ciudad.id}>{ciudad.nombre}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* 3. Selección de Fecha (Se mantiene igual) */}
                <div className="input-group-row dates-row">
                    <div className="input-field">
                        <label htmlFor="fechaIda"><FaCalendarAlt /> Fecha de Ida</label>
                        <input 
                            id="fechaIda"
                            type="date" 
                            value={fecha} 
                            onChange={(e) => setFecha(e.target.value)}
                            min={new Date().toISOString().split('T')[0]} 
                            required
                        />
                    </div>
                    
                    {isRoundTrip && (
                        <div className="input-field">
                            <label htmlFor="fechaVuelta"><FaCalendarAlt /> Fecha de Vuelta</label>
                            <input 
                                id="fechaVuelta"
                                type="date" 
                                required
                            />
                        </div>
                    )}
                </div>

                {/* 4. Botón de Búsqueda (Se mantiene igual) */}
                <button type="submit" className="search-trip-btn">
                    Buscar Viajes
                </button>

            </form>
        </div>
    );
};

export default BookingForm;