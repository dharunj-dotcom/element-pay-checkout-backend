const { decrypt } = require('./encryption');

// ─── Helpers ─────────────────────────────────────────────────────────────────

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&apos;')
    .replace(/"/g, '&quot;');
}

function parsePositiveInt(value) {
  if (!value?.trim()) return null;
  const id = parseInt(value.trim(), 10);
  return Number.isFinite(id) && id > 0 ? id : null;
}

// ─── Token / Order ID Extraction ─────────────────────────────────────────────

function extractOrderIdFromToken(token) {
  if (!token || token.length > 75) return null;
  const decryptionString = process.env.ELEMENT_PAY_ENCRYPTION_STRING;
  if (!decryptionString) return null;
  try {
    const decrypted = decrypt(token);
    if (decrypted && typeof decrypted === 'string') {
      const parts = decrypted.split('|');
      if (parts.length === 2 && parts[1] === decryptionString) {
        return parsePositiveInt(parts[0]);
      }
    }
  } catch (e) {
    console.warn('[Element Pay Callback] Failed to decrypt token:', e.message);
  }
  return null;
}

function validateToken(token) {
  if (!token || token.length > 75) return false;
  const decryptionString = process.env.ELEMENT_PAY_ENCRYPTION_STRING;
  if (!decryptionString) return token != null;
  try {
    const decrypted = decrypt(token);
    if (decrypted && typeof decrypted === 'string') {
      const parts = decrypted.split('|');
      return parts.length === 2 && parts[1] === decryptionString;
    }
  } catch (e) {
    console.warn('[Element Pay Callback] Validation failed:', e.message);
  }
  return false;
}

// ─── Payment Account Create ───────────────────────────────────────────────────

function buildPaymentAccountCreateXml(params) {
  const {
    accountId, accountToken, acceptorId,
    applicationId, applicationName, applicationVersion,
    transactionId, paymentAccountReferenceNumber,
    billingAddress, billingCity, billingZip, billingState,
  } = params;

  return `<?xml version="1.0" encoding="utf-8"?>
<PaymentAccountCreateWithTransID xmlns="https://services.elementexpress.com">
  <Credentials>
    <AccountID>${accountId || ''}</AccountID>
    <AccountToken>${accountToken || ''}</AccountToken>
    <AcceptorID>${acceptorId || ''}</AcceptorID>
  </Credentials>
  <Application>
    <ApplicationID>${applicationId || ''}</ApplicationID>
    <ApplicationName>${applicationName || ''}</ApplicationName>
    <ApplicationVersion>${applicationVersion || ''}</ApplicationVersion>
  </Application>
  <Transaction>
    <TransactionID>${transactionId || ''}</TransactionID>
  </Transaction>
  <PaymentAccount>
    <PaymentAccountType>0</PaymentAccountType>
    <PaymentAccountReferenceNumber>${paymentAccountReferenceNumber || ''}</PaymentAccountReferenceNumber>
  </PaymentAccount>
  <Address>
    <BillingAddress1>${billingAddress || ''}</BillingAddress1>
    <BillingCity>${billingCity || ''}</BillingCity>
    <BillingState>${billingState || ''}</BillingState>
    <BillingZipcode>${billingZip || ''}</BillingZipcode>
  </Address>
</PaymentAccountCreateWithTransID>`;
}

async function createPaymentAccount(transactionId, order) {
  const url = process.env.ELEMENT_PAY_TOKEN_SERVICE_URL;
  if (!url) {
    console.error('[Element Pay] ELEMENT_PAY_TOKEN_SERVICE_URL not configured');
    return null;
  }

  const billing = order.billing_address || {};
  const xml = buildPaymentAccountCreateXml({
    accountId: process.env.ELEMENT_PAY_ACCOUNT_ID,
    accountToken: process.env.ELEMENT_PAY_ACCOUNT_TOKEN,
    acceptorId: process.env.ELEMENT_PAY_ACCEPTOR_ID,
    applicationId: process.env.ELEMENT_PAY_APPLICATION_ID,
    applicationName: process.env.ELEMENT_PAY_APPLICATION_NAME,
    applicationVersion: process.env.ELEMENT_PAY_APPLICATION_VERSION,
    transactionId,
    paymentAccountReferenceNumber: String(order.customer_id || ''),
    billingAddress: billing.street_1,
    billingCity: billing.city,
    billingZip: billing.zip,
    billingState: billing.state,
  });

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml; charset=utf-8' },
      body: xml,
    });
    return await res.text();
  } catch (err) {
    console.error('[Element Pay] createPaymentAccount failed:', err);
    return null;
  }
}

// ─── Credit Card Authorization ────────────────────────────────────────────────

function buildCreditCardAuthXml(params) {
  const {
    accountId, accountToken, acceptorId,
    applicationId, applicationName, applicationVersion,
    terminalId, referenceNumber, ticketNumber,
    transactionAmount, paymentAccountId,
    billingAddress, billingCity, billingZip, billingState,
  } = params;

  const amount = escapeXml(Number(transactionAmount).toFixed(2));

  return `<?xml version="1.0" encoding="utf-8"?>
<CreditCardAuthorization xmlns="https://transaction.elementexpress.com">
  <Credentials>
    <AccountID>${accountId || ''}</AccountID>
    <AccountToken>${accountToken || ''}</AccountToken>
    <AcceptorID>${acceptorId || ''}</AcceptorID>
  </Credentials>
  <Application>
    <ApplicationID>${applicationId || ''}</ApplicationID>
    <ApplicationName>${applicationName || ''}</ApplicationName>
    <ApplicationVersion>${applicationVersion || ''}</ApplicationVersion>
  </Application>
  <Transaction>
    <ReferenceNumber>${referenceNumber || ''}</ReferenceNumber>
    <TicketNumber>${ticketNumber || ''}</TicketNumber>
    <TransactionAmount>${amount}</TransactionAmount>
    <MarketCode>3</MarketCode>
  </Transaction>
  <Terminal>
    <TerminalID>${terminalId || ''}</TerminalID>
    <TerminalType>2</TerminalType>
    <CardPresentCode>3</CardPresentCode>
    <CardholderPresentCode>7</CardholderPresentCode>
    <CardInputCode>4</CardInputCode>
    <CVVPresenceCode>0</CVVPresenceCode>
    <TerminalCapabilityCode>5</TerminalCapabilityCode>
    <TerminalEnvironmentCode>6</TerminalEnvironmentCode>
    <MotoECICode>7</MotoECICode>
  </Terminal>
  <ExtendedParameters>
    <PaymentAccount>
      <PaymentAccountID>${paymentAccountId || ''}</PaymentAccountID>
    </PaymentAccount>
  </ExtendedParameters>
  <Address>
    <BillingAddress1>${billingAddress || ''}</BillingAddress1>
    <BillingCity>${billingCity || ''}</BillingCity>
    <BillingState>${billingState || ''}</BillingState>
    <BillingZipcode>${billingZip || ''}</BillingZipcode>
  </Address>
</CreditCardAuthorization>`;
}

function parsePaymentAccountId(xml) {
  const match = /<PaymentAccountID>([^<]*)<\/PaymentAccountID>/i.exec(xml);
  return match?.[1]?.trim() || null;
}

function parseExpressResponseCode(xml) {
  const match = /<ExpressResponseCode>([^<]*)<\/ExpressResponseCode>/i.exec(xml);
  return match?.[1]?.trim() || null;
}

async function authorizeCreditCard(paymentAccountId, order) {
  const url = process.env.ELEMENT_PAY_TRANSACTION_SERVICE_URL ||
              process.env.ELEMENT_PAY_TRANSACTION_URL;
  if (!url) {
    console.error('[Element Pay] Transaction URL not configured');
    return null;
  }

  const billing = order.billing_address || {};
  const xml = buildCreditCardAuthXml({
    accountId: process.env.ELEMENT_PAY_ACCOUNT_ID,
    accountToken: process.env.ELEMENT_PAY_ACCOUNT_TOKEN,
    acceptorId: process.env.ELEMENT_PAY_ACCEPTOR_ID,
    applicationId: process.env.ELEMENT_PAY_APPLICATION_ID,
    applicationName: process.env.ELEMENT_PAY_APPLICATION_NAME,
    applicationVersion: process.env.ELEMENT_PAY_APPLICATION_VERSION,
    terminalId: process.env.ELEMENT_PAY_TERMINAL_ID,
    referenceNumber: String(order.id),
    ticketNumber: String(order.id),
    transactionAmount: order.total_inc_tax || order.total,
    paymentAccountId,
    billingAddress: billing.street_1,
    billingCity: billing.city,
    billingZip: billing.zip,
    billingState: billing.state,
  });

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml; charset=utf-8' },
      body: xml,
    });
    return await res.text();
  } catch (err) {
    console.error('[Element Pay] authorizeCreditCard failed:', err);
    return null;
  }
}

module.exports = {
  extractOrderIdFromToken,
  validateToken,
  createPaymentAccount,
  authorizeCreditCard,
  parsePaymentAccountId,
  parseExpressResponseCode,
};
