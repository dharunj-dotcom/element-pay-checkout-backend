import React, { useEffect, useRef, useState } from 'react';

export default function ElementPayIframe({ order }) {
  const [iframeUrl, setIframeUrl] = useState(null);
  const [transactionSetupId, setTransactionSetupId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [polling, setPolling] = useState(false);
  const iframeRef = useRef(null);
  const pollIntervalRef = useRef(null);
  const pollStartRef = useRef(null);

  useEffect(() => {
    if (!order) return;
    loadIframe();
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [order]);

  async function loadIframe() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/element-pay/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load payment form');
      setIframeUrl(data.iframeUrl);
      setTransactionSetupId(data.transactionSetupId);
      if (data.transactionSetupId && !String(data.transactionSetupId).startsWith('MOCK-')) {
        startPolling(data.transactionSetupId);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function startPolling(setupId) {
    setPolling(true);
    pollStartRef.current = Date.now();
    const POLL_INTERVAL_MS = 3000;
    const TIMEOUT_MS = 3 * 60 * 1000; // give up after 3 minutes

    pollIntervalRef.current = setInterval(async () => {
      if (Date.now() - pollStartRef.current > TIMEOUT_MS) {
        clearInterval(pollIntervalRef.current);
        setPolling(false);
        return;
      }
      try {
        const res = await fetch(`/api/element-pay/status/${setupId}`);
        const data = await res.json();
        if (data.found) {
          clearInterval(pollIntervalRef.current);
          setPolling(false);
          const status = data.approved ? 'success' : 'failed';
          const params = new URLSearchParams({
            orderId: String(order.id),
            status,
            approvalNumber: data.approvalNumber || '',
          });
          window.location.href = `/confirmation?${params.toString()}`;
        }
      } catch (err) {
        console.error('[Poll] Error checking status:', err.message);
      }
    }, POLL_INTERVAL_MS);
  }

  if (loading) {
    return (
      <div style={styles.loading}>
        <div style={styles.spinner} />
        <p style={{ marginTop: '12px', color: '#546e7a', fontSize: '13px' }}>
          Loading secure payment form...
        </p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.error}>
        <p>Unable to load payment form: {error}</p>
        <button onClick={loadIframe} style={styles.retryBtn}>Try Again</button>
      </div>
    );
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.secureNote}>
        Secure payment powered by WorldPay Element Express
      </div>
      <iframe
        ref={iframeRef}
        src={iframeUrl}
        style={styles.iframe}
        title="Secure Payment Form"
        scrolling="no"
        frameBorder="0"
        onLoad={() => {
          if (iframeRef.current) {
            iframeRef.current.style.height = '420px';
          }
        }}
      />
      {polling && (
        <div style={styles.pollingNote}>
          Waiting for payment confirmation... this page will update automatically.
        </div>
      )}
    </div>
  );
}

const styles = {
  wrapper: {
    marginTop: '16px',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  secureNote: {
    backgroundColor: '#f0f7ff',
    padding: '8px 16px',
    fontSize: '12px',
    color: '#0059a9',
    borderBottom: '1px solid #e0e0e0',
  },
  iframe: {
    width: '100%',
    height: '420px',
    border: 'none',
    display: 'block',
  },
  pollingNote: {
    padding: '10px 16px',
    fontSize: '12px',
    color: '#546e7a',
    backgroundColor: '#fafafa',
    borderTop: '1px solid #e0e0e0',
    textAlign: 'center',
  },
  loading: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '32px',
    backgroundColor: '#fff',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    marginTop: '16px',
  },
  spinner: {
    width: '32px',
    height: '32px',
    border: '3px solid #e0e0e0',
    borderTop: '3px solid #0059a9',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  error: {
    padding: '16px',
    backgroundColor: '#ffebee',
    color: '#c62828',
    borderRadius: '8px',
    marginTop: '16px',
    fontSize: '13px',
  },
  retryBtn: {
    marginTop: '8px',
    padding: '6px 16px',
    backgroundColor: '#0059a9',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px',
  },
};
