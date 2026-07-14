const { encrypt } = require('./encryption');

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&apos;')
    .replace(/"/g, '&quot;');
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function parseTransactionSetupId(xml) {
  const match = /<TransactionSetupID>([^<]*)<\/TransactionSetupID>/i.exec(xml);
  return match?.[1]?.trim() || null;
}

// XML interface base URL (no /express.asmx, no SOAP envelope) — this is the
// currently-maintained interface; the legacy SOAP endpoint rejects this account.
function getTransactionUrl() {
  const url =
    process.env.ELEMENT_PAY_TRANSACTION_URL ||
    process.env.ELEMENT_PAY_ELEMENT_EXPRESS_URL ||
    process.env.ELEMENT_PAY_TRANSACTION_SERVICE_URL;
  if (!url) throw new Error('ELEMENT_PAY_TRANSACTION_URL is not configured');
  return url;
}

function getHostedPaymentsUrl() {
  return requireEnv('ELEMENT_PAY_HOSTED_PAYMENTS_URL');
}

function getCallbackUrl(orderId) {
  const encryptionString = process.env.ELEMENT_PAY_ENCRYPTION_STRING;
  const encryptedOrderId = encryptionString
    ? encrypt(orderId + '|' + encryptionString)
    : orderId;
  const siteUrl = (process.env.APP_URL || 'http://localhost:3001').replace(/\/$/, '');
  return `${siteUrl}/api/element-pay/callback?token=${encodeURIComponent(encryptedOrderId)}`;
}

const TRANSACTION_SETUP_XML_TEMPLATE = `<TransactionSetup xmlns='https://transaction.elementexpress.com'>
  <Credentials>
    <AccountID>{{ACCOUNT_ID}}</AccountID>
    <AccountToken>{{ACCOUNT_TOKEN}}</AccountToken>
    <AcceptorID>{{ACCEPTOR_ID}}</AcceptorID>
  </Credentials>
  <Application>
    <ApplicationID>{{APPLICATION_ID}}</ApplicationID>
    <ApplicationName>{{APPLICATION_NAME}}</ApplicationName>
    <ApplicationVersion>{{APPLICATION_VERSION}}</ApplicationVersion>
  </Application>
  <Transaction>
    <TransactionAmount>{{AMOUNT}}</TransactionAmount>
    <MarketCode>3</MarketCode>
    <ReferenceNumber>{{ORDER_ID}}</ReferenceNumber>
    <TicketNumber>{{ORDER_ID}}</TicketNumber>
    <DuplicateCheckDisableFlag>1</DuplicateCheckDisableFlag>
    <DuplicateOverrideFlag>1</DuplicateOverrideFlag>
  </Transaction>
  <PaymentAccount>
    <PaymentAccountType>0</PaymentAccountType>
    <PaymentAccountReferenceNumber>{{CUSTOMER_ID}}</PaymentAccountReferenceNumber>
    <PASSUpdaterBatchStatus>0</PASSUpdaterBatchStatus>
    <PASSUpdaterOption>0</PASSUpdaterOption>
  </PaymentAccount>
  <Address>
    <BillingAddress1>{{BILLING_ADDRESS}}</BillingAddress1>
    <BillingCity>{{BILLING_CITY}}</BillingCity>
    <BillingZipcode>{{BILLING_ZIP}}</BillingZipcode>
    <BillingState>{{BILLING_STATE}}</BillingState>
  </Address>
  <TransactionSetup>
    <TransactionSetupMethod>1</TransactionSetupMethod>
    <DeviceInputCode>0</DeviceInputCode>
    <Device>0</Device>
    <Embedded>1</Embedded>
    <CVVRequired>1</CVVRequired>
    <AutoReturn>1</AutoReturn>
    <ReturnURL>{{RETURN_URL}}</ReturnURL>
    <ReturnURLTitle></ReturnURLTitle>
    <ProcessTransactionTitle>Pay Now</ProcessTransactionTitle>
    <CustomCss>
      #tableTransactionInformation { display:none; }
      #trWelcomeMessage { display:none; }
      #trLearnMore { display:none; }
      .buttonCancel { display:none; }
      #trFooter { display:none; }
      #trHeader { display:none; }
    </CustomCss>
  </TransactionSetup>
  <Terminal>
    <TerminalID>{{TERMINAL_ID}}</TerminalID>
    <LaneNumber>1</LaneNumber>
    <CardholderPresentCode>7</CardholderPresentCode>
    <CardInputCode>4</CardInputCode>
    <CardPresentCode>3</CardPresentCode>
    <CVVPresenceCode>2</CVVPresenceCode>
    <MotoECICode>7</MotoECICode>
    <TerminalCapabilityCode>5</TerminalCapabilityCode>
    <TerminalEnvironmentCode>6</TerminalEnvironmentCode>
    <TerminalType>2</TerminalType>
  </Terminal>
</TransactionSetup>`;

function buildTransactionSetupXml(order) {
  const billing = order.billing_address || {};
  const amount = Number(order.total_inc_tax || order.total || 1).toFixed(2);
  const orderId = escapeXml(String(order.id));

  return TRANSACTION_SETUP_XML_TEMPLATE
    .replace('{{ACCOUNT_ID}}', escapeXml(requireEnv('ELEMENT_PAY_ACCOUNT_ID')))
    .replace('{{ACCOUNT_TOKEN}}', escapeXml(requireEnv('ELEMENT_PAY_ACCOUNT_TOKEN')))
    .replace('{{ACCEPTOR_ID}}', escapeXml(requireEnv('ELEMENT_PAY_ACCEPTOR_ID')))
    .replace('{{APPLICATION_ID}}', escapeXml(requireEnv('ELEMENT_PAY_APPLICATION_ID')))
    .replace('{{APPLICATION_NAME}}', escapeXml(process.env.ELEMENT_PAY_APPLICATION_NAME || 'ellsworth.com'))
    .replace('{{APPLICATION_VERSION}}', escapeXml(process.env.ELEMENT_PAY_APPLICATION_VERSION || '1.0.1'))
    .replace('{{TERMINAL_ID}}', escapeXml(requireEnv('ELEMENT_PAY_TERMINAL_ID')))
    .replaceAll('{{ORDER_ID}}', orderId)
    .replace('{{CUSTOMER_ID}}', escapeXml(String(order.customer_id || '')))
    .replace('{{AMOUNT}}', amount)
    .replace('{{BILLING_ADDRESS}}', escapeXml(billing.street_1 || ''))
    .replace('{{BILLING_CITY}}', escapeXml(billing.city || ''))
    .replace('{{BILLING_ZIP}}', escapeXml(billing.zip || ''))
    .replace('{{BILLING_STATE}}', escapeXml(billing.state || ''))
    .replace('{{RETURN_URL}}', escapeXml(getCallbackUrl(orderId)));
}

async function postTransactionSetup(order) {
  try {
    const xmlBody = buildTransactionSetupXml(order);

    const response = await fetch(getTransactionUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
      },
      body: xmlBody,
    });

    const body = await response.text();
    console.log('[Element Pay] Outgoing request:', xmlBody);
    console.log('[Element Pay] Raw response:', body.substring(0, 800));
    const transactionSetupId = parseTransactionSetupId(body);
    if (transactionSetupId) {
      console.log('[Element Pay] TransactionSetupID:', transactionSetupId);
    } else {
      console.error('[Element Pay] No TransactionSetupID in response:', body);
    }
    return transactionSetupId;
  } catch (error) {
    console.error('[Element Pay] Transaction setup failed:', error);
    return null;
  }
}



function getReportingUrl() {
  return process.env.ELEMENT_PAY_REPORTING_URL || 'https://certreporting.elementexpress.com/';
}

async function queryTransactionStatus(transactionSetupId) {
  try {
    const body = `<TransactionQuery xmlns="https://reporting.elementexpress.com"><Credentials><AccountID>${escapeXml(requireEnv('ELEMENT_PAY_ACCOUNT_ID'))}</AccountID><AccountToken>${escapeXml(requireEnv('ELEMENT_PAY_ACCOUNT_TOKEN'))}</AccountToken><AcceptorID>${escapeXml(requireEnv('ELEMENT_PAY_ACCEPTOR_ID'))}</AcceptorID></Credentials><Application><ApplicationID>${escapeXml(requireEnv('ELEMENT_PAY_APPLICATION_ID'))}</ApplicationID><ApplicationName>${escapeXml(process.env.ELEMENT_PAY_APPLICATION_NAME || 'ellsworth.com')}</ApplicationName><ApplicationVersion>${escapeXml(process.env.ELEMENT_PAY_APPLICATION_VERSION || '1.0.1')}</ApplicationVersion></Application><Parameters><TransactionSetupID>${escapeXml(transactionSetupId)}</TransactionSetupID></Parameters></TransactionQuery>`;

    const response = await fetch(getReportingUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml; charset=utf-8' },
      body,
    });

    const xml = await response.text();
    console.log('[Element Pay] Query response:', xml.substring(0, 1500));

    const statusMatch = /<TransactionStatus>([^<]*)<\/TransactionStatus>/i.exec(xml);
    const codeMatch = /<ExpressResponseCode>([^<]*)<\/ExpressResponseCode>/i.exec(xml);
    const approvalMatch = /<ApprovalNumber>([^<]*)<\/ApprovalNumber>/i.exec(xml);
    const avsMatch = /<AVSResponseCode>([^<]*)<\/AVSResponseCode>/i.exec(xml);
    const cvvMatch = /<CVVResponseCode>([^<]*)<\/CVVResponseCode>/i.exec(xml);
    const cardMatch = /<CardNumberMasked>([^<]*)<\/CardNumberMasked>/i.exec(xml);
    const amountMatch = /<TransactionAmount>([^<]*)<\/TransactionAmount>/i.exec(xml);

    if (!statusMatch) {
      // No transaction found yet — likely still processing, or payment wasn't submitted
      return { found: false };
    }

    return {
      found: true,
      status: statusMatch[1].trim(),
      approved: codeMatch?.[1]?.trim() === '0',
      approvalNumber: approvalMatch?.[1]?.trim() || null,
      avsResponseCode: avsMatch?.[1]?.trim() || null,
      cvvResponseCode: cvvMatch?.[1]?.trim() || null,
      cardMasked: cardMatch?.[1]?.trim() || null,
      amount: amountMatch?.[1]?.trim() || null,
    };
  } catch (error) {
    console.error('[Element Pay] Query failed:', error);
    return { found: false, error: error.message };
  }
}

module.exports = {
  postTransactionSetup,
  getHostedPaymentsUrl,
  getCallbackUrl,
  queryTransactionStatus,
};


