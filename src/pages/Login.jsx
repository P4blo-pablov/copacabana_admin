import { useEffect, useState } from "react";
import { client } from '../supabase/client';
import { useNavigate } from "react-router-dom";
import './Login.css';

function Login() {
    const [email, setEmail] = useState('');
    const navigate = useNavigate();

    // Función (email)
    const handleSubmit = async (evento) => {
        evento.preventDefault();
        try {
            const { data, error } = await client.auth.signInWithOtp({
                email,
            });

            if (error) throw error;
            alert("Se ha enviado un enlace de inicio de sesión a tu correo electrónico.");
            
        } catch (error) {
            console.error(error);
            alert("Error al intentar iniciar sesión. Verifica tu email.");
        }
    };

    //Iniciar sesión Google
    const signInWithGoogle = async () => {
        try {
            const { data, error } = await client.auth.signInWithOAuth({
                provider: 'google', // Indicamos que el proveedor es Google
                options: {
                    // Redirigir al usuario de vuelta a la URL actual después de Google.
                    // Asegúrate que esta URL esté configurada en tus ajustes de Supabase.
                    redirectTo: window.location.origin 
                }
            });

            if (error) throw error;
            
        } catch (error) {
            console.error('Error al iniciar sesión con Google:', error);
        }
    };
    
    useEffect(() => {
        // const checkUser = async () => {
        //     const { data } = await client.auth.getSession();
        //     if (data.session) {
        //         navigate("/home");
        //     }
        // };
        // checkUser();
        
        // Manejo de la URL después de la redirección de Google
        const { data: authListener } = client.auth.onAuthStateChange(
            (event, session) => {
                // if (session) {
                //     navigate('/home');
                // }
            }
        );

        return () => {
            authListener.subscription.unsubscribe();
        };

    }, [navigate]);

    return (
        <div className="login-container">
            {/* Parte blanca con texto */}
            <div className="login-intro-box">
                <h1>Trans Copacabana S.A.</h1> 
                <p>somos los mejores en lo que hacemos</p>
            </div>

            {/* Parte oscura con el formulario */}
            <div className="login-form-box">
                {/* Botón de Google (NUEVO) */}
                <button 
                    onClick={signInWithGoogle} 
                    className="google-button"
                    type="button" // Importante: evita que se active el submit del form
                >
                    <i className="google-icon"></i> {/* Icono de Google (se añade con CSS) */}
                     con Google
                </button>
                
                {/* Separador "o" */}
                <div className="separator">O</div>

                <form onSubmit={handleSubmit}>
                    <label htmlFor="email">Email</label>
                    <input 
                        id="email"
                        type="email" 
                        name="email" 
                        onChange={evento => setEmail(evento.target.value)} 
                        required
                    />
                    <div className="input-line"></div> 
                    
                    <button type="submit">ENVIAR</button>
                </form>
            </div>
        </div>
    )
}

export default Login;