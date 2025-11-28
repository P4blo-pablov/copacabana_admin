
import { useEffect } from 'react'
import {Routes, Route, useNavigate} from 'react-router-dom'

import Login from './pages/Login'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import BookingPage from './pages/BookingPage'
import SeatSelectionAndBilling from './pages/SeatSelectionAndBilling'
import PaymentPage from './pages/PaymentPage'
import AdminRoute from './utils/AdminRoute.jsx'
import ManagementPage from './pages/ManagementPage.jsx'
import ProtectedLoginRoute from './utils/ProtectedLoginRoute.jsx'
import AdminSeatManagementPage from './pages/AdminSeatManagementPage.jsx'
import {client} from './supabase/client'


function App() { 
  const navigate = useNavigate();

  useEffect(()=>{
    const { data: authListener } = client.auth.onAuthStateChange(async (event, session) => {
      if (!session) {
        // Si NO hay sesión y NO estamos en /login, redirigir al login
         if (window.location.pathname !== '/login') {
           navigate('/login');
        }
      } else {
        // Si HAY sesión, decidir a dónde redirigir solo si está en una ruta "neutral"
        const currentPath = window.location.pathname;
        // Rutas donde SÍ queremos redirigir automáticamente
         const shouldRedirect = currentPath === '/' || currentPath === '/login' || currentPath === '/home';
           if (shouldRedirect) {
           const userId = session.user.id;
           const { data: profile, error } = await client
            .from('profiles')
            .select('is_admin')
            .eq('id', userId)
            .single();

            if (profile?.is_admin) {
              navigate('/admin/gestion');
              } else {
                navigate('/'); 
            }
        }
      }
    });
    
    return () => {
      authListener.subscription.unsubscribe();
    };
     
  }, [navigate]) //dependencia

  return (
    <div className="App">
      <Routes>
        <Route path="/" element = {<Home />}/>
        <Route 
            path="/login" 
            element={
              <ProtectedLoginRoute>
                  <Login />
              </ProtectedLoginRoute>
            } 
        />
        <Route path="*" element = {<NotFound />}/>
        <Route path="/reserva" element = {<BookingPage />}/>
        <Route path="/select-seats/:tripId" element = {<SeatSelectionAndBilling />} />
        <Route path="/payment" element={<PaymentPage />} />
        <Route 
          path="/admin/gestion" 
          element={
            <AdminRoute>
              <ManagementPage /> 
            </AdminRoute>
          } 
        />
        <Route 
          path="/admin/gestion-asientos/:tripId" 
          element={
              <AdminRoute>
                  <AdminSeatManagementPage /> 
              </AdminRoute>
          } 
        />
      </Routes>
    </div>  
  );
}

export default App
