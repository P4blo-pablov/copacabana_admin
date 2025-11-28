import React, { useState } from 'react';
import './BookingForm.css'; 

// Importamos íconos 
import { FaBus, FaCalendarAlt, FaExchangeAlt } from 'react-icons/fa';

const BookingForm = ({ ciudades, onSearch }) => { 
    const [origen, setOrigen] = useState('');
    const [destino, setDestino] = useState('');
    const [fecha, setFecha] = useState('');
    const [isRoundTrip, setIsRoundTrip] = useState(false);

    const handleSwap = () => {
        setOrigen(destino);
        setDestino(origen);
    };

    // Función de utilidad para convertir a formato YYYY-MM-DD
    const formatToSupabaseDate = (dateString) => {
        // La mayoría de los inputs type="date" modernos ya devuelven YYYY-MM-DD.
        // Pero si tu input devuelve DD-MM-YYYY (ej. 27-11-2025), esta lógica corrige:
        
        if (dateString) {
            // Intenta dividir por '/' o '-'
            const parts = dateString.split(/[-\/]/);
            
            if (parts.length === 3) {
                // Si el formato es DD-MM-YYYY (o DD/MM/YYYY)
                if (parts[0].length !== 4) { 
                    const [day, month, year] = parts;
                    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                }
            }
        }
        // Devuelve la cadena original si es YYYY-MM-DD o si es inválida/vacía
        return dateString;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        
        if (!origen || !destino || !fecha) {
            alert('Por favor, selecciona Origen, Destino y Fecha.');
            return;
        }

        // 🚨 FIX 2: Usar la función de conversión de fecha aquí
        const formattedFecha = formatToSupabaseDate(fecha);
        
        onSearch({ origen, destino, fecha: formattedFecha, isRoundTrip });
    };
    
    // ❌ FIX 1: ESTAS LÍNEAS FUERON EL ORIGEN DEL BUUCLE INFINITO Y DEBEN ELIMINARSE.
    // ❌ const formattedFecha = formatToSupabaseDate(fecha);
    // ❌ onSearch({ origen, destino, fecha: formattedFecha, isRoundTrip });


    return (
        <div className="booking-form-container">
            <h2><FaBus /> Encuentra tu Viaje</h2>
            
            {/* 🚨 LLAMADA A handleSubmit AL ENVIAR EL FORMULARIO */}
            <form onSubmit={handleSubmit} className="booking-form">
                
                {/* 1. Selección de Trayecto */}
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
                            {ciudades.map(ciudad => (
                                <option key={ciudad.id} value={ciudad.nombre}>{ciudad.nombre}</option>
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
                            {ciudades.map(ciudad => (
                                <option key={ciudad.id} value={ciudad.nombre}>{ciudad.nombre}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* 3. Selección de Fecha */}
                <div className="input-group-row dates-row">
                    
                    <div className="input-field">
                        <label htmlFor="fechaIda"><FaCalendarAlt /> Fecha de Ida</label>
                        <input 
                            id="fechaIda"
                            type="date" 
                            value={fecha} 
                            onChange={(e) => setFecha(e.target.value)}
                            // Establece la fecha mínima al día actual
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
                                // Podrías añadir lógica para manejar el estado de fechaVuelta aquí
                            />
                        </div>
                    )}

                </div>

                {/* 4. Botón de Búsqueda */}
                <button type="submit" className="search-trip-btn">
                    Buscar Viajes
                </button>

            </form>
        </div>
    );
};

export default BookingForm;