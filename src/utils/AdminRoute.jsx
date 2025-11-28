import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { client } from '../supabase/client'; // Asegúrate que la ruta a 'client' es correcta

const AdminRoute = ({ children }) => {
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        const checkAdmin = async () => {
            setLoading(true);

            // 1. Obtener la sesión actual
            const { data: { session } } = await client.auth.getSession();
            
            if (session) {
                // 2. Consultar la tabla `profiles` usando el ID del usuario
                const { data: profile, error } = await client
                    .from('profiles')
                    .select('is_admin')
                    .eq('id', session.user.id)
                    .single(); // Esperar un único resultado
                if (error) {
                    console.error('Error al obtener perfil:', error.message);
                }

                // 3. Verificar si el usuario es administrador
                if (profile && profile.is_admin) {
                    setIsAdmin(true);
                } else {
                    setIsAdmin(false);
                }
            } else {
                // No hay sesión, no puede ser admin
                setIsAdmin(false);
            }
            setLoading(false);
        };

        checkAdmin();

        // Listener para re-evaluar la autenticación si cambia la sesión
        const { data: authListener } = client.auth.onAuthStateChange(
            (event, session) => {
                // Revisa la sesión si hay un cambio
                if (session) {
                    checkAdmin(); 
                } else {
                    setIsAdmin(false);
                    setLoading(false);
                }
            }
        );

        return () => {
             authListener.subscription.unsubscribe();
        };

    }, []);

    // 4. Muestra un indicador mientras carga
    if (loading) {
        return <div>Verificando permisos...</div>;
    }
    
    // 5. Lógica de Enrutamiento
    // Si NO es administrador, lo redirigimos a la página de inicio o login
    if (!isAdmin) {
        // Redirigir a /home o /login si no hay sesión
        return <Navigate to="/home" replace />; 
    }

    // Si es administrador, muestra el componente hijo (la página de gestión)
    return children;
};

export default AdminRoute;