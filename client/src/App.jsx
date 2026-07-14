import React from 'react';
import CheckoutPage from './pages/CheckoutPage';
import ConfirmationPage from './pages/ConfirmationPage';

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const isConfirmation = window.location.pathname === '/confirmation';

  if (isConfirmation) {
    return <ConfirmationPage
      orderId={params.get('orderId')}
      status={params.get('status')}
    />;
  }

  const paymentStatus = params.get('payment');
  return <CheckoutPage paymentStatus={paymentStatus} />;
}
