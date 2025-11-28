import { useState } from "react";
import './Barrab.css'; 

const Barrab = ({ departamentos, onSelect }) => {
  const [search, setSearch] = useState("");
  const [showResults, setShowResults] = useState(false); 

  // Filtrado de departamentos búsqueda
  const filtered = departamentos.filter((d) =>
    d.nombre.toLowerCase().includes(search.toLowerCase())
  );

  // Manejar la selección de un departamento
  const handleSelect = (nombreDepto) => {
    setSearch(nombreDepto); 
    onSelect(nombreDepto); 
    setShowResults(false); // Oculta lista despues de seleccionar
  };

  // Manejar el cambio en el input
  const handleChange = (e) => {
    const value = e.target.value;
    setSearch(value);
    // Muestra la lista si hay texto, ocultar si se vacía
    setShowResults(value.length > 0); 
  };
  
  return (
    <div className="barrab-wrapper">
      <input
        type="text"
        placeholder=" A donde quieres ir..."
        value={search}
        onChange={handleChange}
        // Mostrar la lista al enfocar si ya hay texto
        onFocus={() => search.length > 0 && setShowResults(true)} 
        className="barrab-input"
      />

      {/* Mostrar la lista solo si hay resultados Y showResults es true */}
      {showResults && filtered.length > 0 && (
        <ul className="barrab-list">
          {filtered.map((d) => (
            <li 
              key={d.id} 
              onClick={() => handleSelect(d.nombre)}
            >
              {d.nombre}
            </li>
          ))}
        </ul>
      )}
      
      {/* Mostrar mensaje de "No encontrado" */}
      {showResults && search.length > 0 && filtered.length === 0 && (
          <ul className="barrab-list">
            <li className="no-results-item">No se encontraron destinos para "{search}"</li>
          </ul>
      )}
    </div>
  );
};

export default Barrab;