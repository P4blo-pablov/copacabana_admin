import { useEffect, useState } from "react";
import { client } from "../supabase/client";
import { useNavigate } from "react-router-dom";
import { FaFacebookF, FaInstagram, FaWhatsapp } from 'react-icons/fa';
import './Home.css'; 

function Home() {
  const navigate = useNavigate();
  const [departamentos, setDepartamentos] = useState([]);
  const [selected, setSelected] = useState("");

  // Traer departamentos de Supabase
  useEffect(() => {
    const fetchDepartamentos = async () => {
      const { data, error } = await client
        .from("Deptos")
        .select("*")
        .order("nombre", { ascending: true });

      if (error) console.error(error);
      else setDepartamentos(data);
    };

    fetchDepartamentos();
  }, []);

  const handleBookNow = () => {
      navigate('/reserva'); // Ruta definida en App.jsx
  };
  //forzar logout
  const handleLogout = async () => {
    try {
      await client.auth.signOut();
      // 🚨 SOLUCIÓN: Usar window.location.replace para forzar la recarga
      window.location.replace("/login");  
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
      // En caso de error, todavía forzamos la recarga para limpiar el estado
      window.location.replace("/login"); 
    }
  };
  return (
    <div className="home-container">
      {/* BARRA DE NAVEGACIÓN ARRIBA */}
      <nav className="navbar">
        <div className="logo">LOCOTOS</div>
        {<ul className="nav-links">
          <li><a href="#">ACERCA DE</a></li>
          <li><a href="#">CIUDADES</a></li>
          <li><a href="#">CONTACT</a></li>
        </ul>}
        {/* Acciones de navegación: Botones */}
        <div className="nav-actions">
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
          <button className="book-trip-btn" onClick={handleBookNow}>RESERVA</button>
        </div>
      </nav>

      {/*SECCIÓN foto PRINCIPAL Fondo CSS*/}
      <div className="hero-section">
        {/* Capa para mejorar contraste del texto */}
        <div className="hero-overlay"></div>
        
        {/* Contenido principal del Hero (Título y Botones) */}
        <div className="hero-content">
          <p className="hero-subtitle">lleva tus viajes a otro nivel</p>
          <h1 className="hero-title">
            la mejor<br />
            Experiencia <br />
            de viajar!
          </h1>
        </div>
      </div>
      
    {/* FOOTER (PIE DE PÁGINA)*/}
      <footer className="main-footer">
        <div className="footer-content">
          
          {/* Columna 1: Contacto Principal */}
          <div className="footer-section contact-info">
            <h3>Contacto</h3>
            {/* Puedes añadir íconos de contacto si quieres, por ejemplo: <MdEmail /> */}
            <p>📧 Email: locotos.picantes@gmail.com </p>
            <p>📞 Teléfono: +591 72493013</p>
            <p>📍 Dirección: Calle del Viajero, 123</p>
          </div>

          {/* Columna 2: Redes Sociales (Íconos) */}
          <div className="footer-section social-media">
            <h3>Síguenos</h3>
            <div className="social-icons">
              
              {/* Iconos de face insta wasa*/}
              <a href="https://www.facebook.com/share/1ACmeQz2Tp/?mibextid=wwXIfr" target="_blank" aria-label="Facebook" className="social-icon">
                <FaFacebookF /> 
              </a>
              
              <a href="https://www.instagram.com/transcopacabanasa?igsh=MWxqMGc3am9zbnpyMg==" target="_blank" aria-label="Instagram" className="social-icon">
                <FaInstagram /> 
              </a>
              
              <a href="https://whatsapp.com/dl/." target="_blank" aria-label="WhatsApp" className="social-icon">
                <FaWhatsapp /> 
              </a>
            </div>
          </div>

          {/* Columna 3: Navegación Rápida */}
          <div className="footer-section quick-links">
            <h3>Navegación</h3>
            <ul>
              <li><a href="#">Acerca de</a></li>
              <li><a href="#">Tour</a></li>
            </ul>
          </div>
        </div>
        
        {/* Derechos de autor */}
        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} LOCOTOS. Todos los derechos reservados.</p>
        </div>
      </footer>
    </div>
  );
}

export default Home;