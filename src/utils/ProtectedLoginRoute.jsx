// src/utils/ProtectedLoginRoute.jsx

import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { client } from '../supabase/client'; // Asegúrate de la ruta

const ProtectedLoginRoute = ({ children }) => {
    const [loading, setLoading] = useState(true);
    const [session, setSession] = useState(null);

    useEffect(() => {
        let isMounted = true;

        const checkSession = async () => {
            const { data: { session: currentSession } } = await client.auth.getSession();
            
            if (isMounted) {
                setSession(currentSession);
                setLoading(false);
            }
        };

        checkSession();

        // Escucha cambios de sesión
        const { data: authListener } = client.auth.onAuthStateChange(
            (event, currentSession) => {
                if (isMounted) {
                    setSession(currentSession);
                    setLoading(false); 
                }
            }
        );

        return () => {
            isMounted = false;
            authListener.subscription.unsubscribe();
        };

    }, []);

    if (loading) {
        // Muestra un cargador rápido mientras se verifica
        return <div style={{ textAlign: 'center', padding: '50px' }}>Verificando acceso...</div>;
    }
    
    // Si hay una sesión activa, redirige a la ruta principal ('/')
    if (session) {
        // Usamos '/' porque tu App.jsx ya resuelve '/' como <Home />
        // y el AdminRoute se encargará de cualquier lógica posterior.
        return <Navigate to="/" replace />; 
    }

    // Si NO hay sesión, permite el acceso al componente hijo (el Login o la Home, según donde lo uses)
    return children;
};

export default ProtectedLoginRoute;