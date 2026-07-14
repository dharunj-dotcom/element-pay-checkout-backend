import React from 'react';

export default function ConfirmationPage({ orderId, status }) {
  const isSuccess = status === 'success';
  const isPending = status === 'pending';
  const isFailed = status === 'failed' || status === 'error';

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div style={styles.logo}>Ellsworth Adhesives</div>
      </div>

      <div style={styles.container}>
        <div style={styles.card}>
          {isSuccess && (
            <>
              <div style={styles.iconSuccess}>✓</div>
              <h1 style={styles.title}>Order Confirmed!</h1>
              <p style={styles.message}>
                Your payment was successful. Your order #{orderId} has been confirmed
                and is now awaiting fulfillment.
              </p>
              <div style={styles.orderBox}>
                <span style={styles.orderLabel}>Order Number</span>
                <span style={styles.orderNumber}>#{orderId}</span>
              </div>
              <p style={styles.subMessage}>
                You will receive a confirmation email shortly with your order details.
              </p>
            </>
          )}

          {isPending && (
            <>
              <div style={styles.iconPending}>⏳</div>
              <h1 style={styles.title}>Payment Pending</h1>
              <p style={styles.message}>
                Your order #{orderId} has been received. Payment processing is in progress.
              </p>
            </>
          )}

          {isFailed && (
            <>
              <div style={styles.iconFailed}>✗</div>
              <h1 style={{ ...styles.title, color: '#c62828' }}>Payment Failed</h1>
              <p style={styles.message}>
                We were unable to process your payment for order #{orderId}.
                Please try again with a different card.
              </p>
              <button
                onClick={() => window.location.href = '/'}
                style={styles.retryBtn}
              >
                Try Again
              </button>
            </>
          )}

          <button
            onClick={() => window.location.href = '/'}
            style={styles.homeBtn}
          >
            Return to Shop
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', backgroundColor: '#f5f5f5' },
  header: {
    backgroundColor: '#0059a9',
    padding: '16px 32px',
  },
  logo: { color: '#fff', fontSize: '20px', fontWeight: '700' },
  container: {
    maxWidth: '560px',
    margin: '60px auto',
    padding: '0 16px',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: '12px',
    padding: '48px 40px',
    textAlign: 'center',
    border: '1px solid #e0e0e0',
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
  },
  iconSuccess: {
    width: '64px', height: '64px',
    borderRadius: '50%',
    backgroundColor: '#e8f5e9',
    color: '#2e7d32',
    fontSize: '32px',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 20px',
  },
  iconPending: {
    fontSize: '48px',
    marginBottom: '16px',
  },
  iconFailed: {
    width: '64px', height: '64px',
    borderRadius: '50%',
    backgroundColor: '#ffebee',
    color: '#c62828',
    fontSize: '32px',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 20px',
  },
  title: {
    fontSize: '26px',
    fontWeight: '700',
    color: '#0F2133',
    marginBottom: '12px',
  },
  message: {
    fontSize: '15px',
    color: '#546e7a',
    lineHeight: '1.6',
    marginBottom: '24px',
  },
  orderBox: {
    backgroundColor: '#f0f7ff',
    borderRadius: '8px',
    padding: '16px',
    marginBottom: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  orderLabel: { fontSize: '12px', color: '#546e7a' },
  orderNumber: { fontSize: '24px', fontWeight: '700', color: '#0059a9' },
  subMessage: { fontSize: '13px', color: '#90a4ae', marginBottom: '24px' },
  retryBtn: {
    width: '100%', padding: '12px',
    backgroundColor: '#c62828', color: '#fff',
    border: 'none', borderRadius: '8px',
    fontSize: '16px', fontWeight: '600',
    cursor: 'pointer', marginBottom: '12px',
  },
  homeBtn: {
    width: '100%', padding: '12px',
    backgroundColor: '#fff', color: '#0059a9',
    border: '1px solid #0059a9', borderRadius: '8px',
    fontSize: '16px', fontWeight: '600',
    cursor: 'pointer', marginTop: '8px',
  },
};
