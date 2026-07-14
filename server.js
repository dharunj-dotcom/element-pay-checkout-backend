require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { postTransactionSetup, getHostedPaymentsUrl } = require('./server/elementPaySetup');
const {
  extractOrderIdFromToken,
  validateToken,
  createPaymentAccount,
  authorizeCreditCard,
  parsePaymentAccountId,
  parseExpressResponseCode,
} = require('./server/elementPayCallback');

const app = express();
const PORT = process.env.PORT || 3001;

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || 'content-type');
  res.header('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.text({ type: 'text/xml' }));

// Serve React build
app.use(express.static(path.join(__dirname, 'public')));

// ─── API: Create Transaction Setup (get iframe URL) ──────────────────────────
app.post('/api/element-pay/setup', async (req, res) => {
  const { order } = req.body;
  if (!order) {
    return res.status(400).json({ error: 'Order data is required' });
  }

  try {
    let transactionSetupId = await postTransactionSetup(order);
    
    // MOCK MODE: if real API fails, use a mock TransactionSetupID for UI testing
    const useMock = process.env.ELEMENT_PAY_MOCK_MODE === 'true' || !transactionSetupId;
    if (useMock) {
      console.log('[MOCK MODE] Using mock TransactionSetupID for testing');
      transactionSetupId = 'MOCK-' + Date.now();
    }
    
    if (!transactionSetupId) {
      return res.status(500).json({ error: 'Failed to get TransactionSetupID from Element Express' });
    }

    let iframeUrl;
    if (useMock || transactionSetupId.startsWith('MOCK-')) {
      // Use mock iframe URL pointing to our own mock payment page
      iframeUrl = `/mock-payment?TransactionSetupID=${transactionSetupId}&amount=${order.total_inc_tax}&orderId=${order.id}`;
    } else {
      const hostedPaymentsUrl = getHostedPaymentsUrl();
      iframeUrl = `${hostedPaymentsUrl}?TransactionSetupID=${transactionSetupId}`;
    }

    console.log('[Setup] iframeUrl:', iframeUrl);
    res.json({ transactionSetupId, iframeUrl, isMock: useMock });
  } catch (err) {
    console.error('[Setup] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── API: Element Pay Callback (called by Element Express after payment) ─────
app.options('/api/element-pay/callback', (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.sendStatus(204);
});

app.get('/api/element-pay/callback', async (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  await handleCallback(req, res, req.query);
});

app.post('/api/element-pay/callback', async (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  const form = { ...req.query, ...req.body };
  await handleCallback(req, res, form);
});

// --- API: Poll transaction status (for Embedded mode, which has no ReturnURL callback) -
app.get('/api/element-pay/status/:transactionSetupId', async (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  try {
    const { queryTransactionStatus } = require('./server/elementPaySetup');
    const result = await queryTransactionStatus(req.params.transactionSetupId);
    res.json(result);
  } catch (err) {
    console.error('[Status] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

async function handleCallback(req, res, form) {
  console.log('[Callback] Received:', form);

  const token = form.token;

  // Handle mock tokens
  let orderId;
  if (token && token.startsWith('MOCK_TOKEN_')) {
    orderId = parseInt(token.replace('MOCK_TOKEN_', ''));
    console.log('[MOCK Callback] Mock token, orderId:', orderId);
  } else {
    // Validate real token
    if (!validateToken(token)) {
      console.error('[Callback] Invalid token');
      return res.redirect(`/?payment=failed&reason=invalid_token`);
    }
    orderId = extractOrderIdFromToken(token);
    if (!orderId) {
      console.error('[Callback] Could not extract order ID from token');
      return res.redirect(`/?payment=failed&reason=invalid_order`);
    }
  }

  console.log('[Callback] Order ID:', orderId);

  const transactionId = form.TransactionID || form.transactionId;
  const isMockTransaction = transactionId && transactionId.startsWith('MOCK-TXN-');
  const expressResponseCode = form.ExpressResponseCode;
  
  // Handle mock declined
  if (form.result === 'declined' || expressResponseCode === '5') {
    console.log('[Callback] Payment declined (mock or real)');
    return res.redirect(`/confirmation?orderId=${orderId}&status=failed`);
  }
  
  if (!transactionId) {
    console.error('[Callback] No TransactionID in callback');
    return res.redirect(`/confirmation?orderId=${orderId}&status=pending`);
  }
  
  // For mock transactions skip payment account creation
  if (isMockTransaction) {
    console.log('[MOCK Callback] Simulating successful payment for order:', orderId);
    await updateBigCommerceOrderStatus(orderId, 11);
    return res.redirect(`/confirmation?orderId=${orderId}&status=success`);
  }

  try {
    // Step 1: Fetch order from BigCommerce
    const order = await getBigCommerceOrder(orderId);
    if (!order) {
      console.error('[Callback] Could not fetch order:', orderId);
      return res.redirect(`/confirmation?orderId=${orderId}&status=pending`);
    }

    // Step 2: Create Payment Account
    const paymentAccountXml = await createPaymentAccount(transactionId, order);
    const paymentAccountId = paymentAccountXml
      ? parsePaymentAccountId(paymentAccountXml)
      : null;

    if (!paymentAccountId) {
      console.error('[Callback] Could not create payment account');
      return res.redirect(`/confirmation?orderId=${orderId}&status=pending`);
    }

    console.log('[Callback] PaymentAccountID:', paymentAccountId);

    // Step 3: Authorize Credit Card
    const authXml = await authorizeCreditCard(paymentAccountId, order);
    const responseCode = authXml ? parseExpressResponseCode(authXml) : null;

    console.log('[Callback] Auth response code:', responseCode);

    // Step 4: Update BigCommerce order status
    if (responseCode === '0') {
      // Success — update order to "Awaiting Fulfillment" (status 11)
      await updateBigCommerceOrderStatus(orderId, 11);
      console.log('[Callback] Payment successful, order updated');
      return res.redirect(`/confirmation?orderId=${orderId}&status=success`);
    } else {
      console.error('[Callback] Authorization failed, response code:', responseCode);
      return res.redirect(`/confirmation?orderId=${orderId}&status=failed`);
    }
  } catch (err) {
    console.error('[Callback] Error:', err.message);
    return res.redirect(`/confirmation?orderId=${orderId}&status=error`);
  }
}

// ─── BigCommerce Helpers ──────────────────────────────────────────────────────

async function getBigCommerceOrder(orderId) {
  const storeHash = process.env.BC_STORE_HASH;
  const accessToken = process.env.BC_ACCESS_TOKEN;
  if (!storeHash || !accessToken) {
    console.error('[BC] Missing BC_STORE_HASH or BC_ACCESS_TOKEN');
    return null;
  }

  try {
    const res = await fetch(
      `https://api.bigcommerce.com/stores/${storeHash}/v2/orders/${orderId}`,
      {
        headers: {
          'X-Auth-Token': accessToken,
          Accept: 'application/json',
        },
      }
    );
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error('[BC] getBigCommerceOrder failed:', err);
    return null;
  }
}

async function updateBigCommerceOrderStatus(orderId, statusId) {
  const storeHash = process.env.BC_STORE_HASH;
  const accessToken = process.env.BC_ACCESS_TOKEN;
  if (!storeHash || !accessToken) return;

  try {
    await fetch(
      `https://api.bigcommerce.com/stores/${storeHash}/v2/orders/${orderId}`,
      {
        method: 'PUT',
        headers: {
          'X-Auth-Token': accessToken,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ status_id: statusId }),
      }
    );
    console.log(`[BC] Order ${orderId} status updated to ${statusId}`);
  } catch (err) {
    console.error('[BC] updateBigCommerceOrderStatus failed:', err);
  }
}

// ─── Serve React app ──────────────────────────────────────────────────────────
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Element Pay Checkout app running at http://localhost:${PORT}`);
});





