import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaCreditCard, FaLock, FaCheckCircle } from 'react-icons/fa';
import { client } from '../supabase/client';
import './PaymentPage.css';

function PaymentPage() {
    const location = useLocation();
    const navigate = useNavigate();
    
    // Obtener los datos de la factura que pasamos por state
    const factura = location.state?.factura;

    const [processing, setProcessing] = useState(false);
    
    // Si no hay datos de factura, redirigir
    if (!factura) {
        alert("Error: No se encontró la factura a pagar. Volviendo al inicio.");
        navigate('/');
        return null;
    }

    const handlePaymentSubmit = async (e) => {
        e.preventDefault();
        setProcessing(true);
        
        // **SIMULACIÓN DE PASARELA DE PAGO REAL**
        // En una app real, aquí se llamaría a Stripe.js o PayPal SDK
        await new Promise(resolve => setTimeout(resolve, 2000)); // Esperar 2 segundos simulando la latencia del pago

        try {
            // 1. ACTUALIZAR EL ESTADO DE LA RESERVA A 'PAGADO'
            const { error } = await client
                .from('reservas')
                .update({ estado: 'PAGADO' })
                .eq('id', factura.id);

            if (error) throw new Error('Error al actualizar el estado de pago: ' + error.message);

            // 2. ÉXITO
            alert(`Pago exitoso para la Reserva ID ${factura.id}. ¡Tu boleto está listo!`);
            navigate('/confirmation', { state: { factura } }); // Redirigir a una página de confirmación

        } catch (error) {
            console.error('Fallo en el proceso de pago:', error);
            alert(`Fallo en el pago: ${error.message}.`);
            setProcessing(false);
        }
    };

    return (
        <div className="payment-page-container">
            <div className="payment-card">
                <h2><FaLock /> Pago Seguro</h2>
                <div className="payment-summary">
                    <p>Reserva ID: <strong>{factura.id.substring(0, 8)}...</strong></p>
                    <p>Ruta: <strong>{factura.origen || 'N/A'} → {factura.destino || 'N/A'}</strong></p>
                    <p className="payment-total">Total a pagar: <span>Bs. {factura.total.toFixed(2)}</span></p>
                </div>

                <form onSubmit={handlePaymentSubmit}>
                    <h4>Datos de la Tarjeta</h4>
                    <input type="text" placeholder="Número de Tarjeta" required />
                    <div className="input-group">
                        <input type="text" placeholder="MM/AA" required />
                        <input type="text" placeholder="CVC" required />
                    </div>
                    <input type="text" placeholder="Nombre en la Tarjeta" required />

                    <button 
                        type="submit" 
                        className="pay-button" 
                        disabled={processing}
                    >
                        {processing ? (
                            <span>Procesando...</span>
                        ) : (
                            <span><FaCreditCard /> Pagar Bs. {factura.total.toFixed(2)}</span>
                        )}
                    </button>
                    <p className="secure-text"><FaCheckCircle /> Transacción cifrada con SSL</p>
                </form>
            </div>
        </div>
    );
}

export default PaymentPage;