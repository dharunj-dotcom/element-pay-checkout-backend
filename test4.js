fetch('https://certtransaction.elementexpress.com/express.asmx', {
  method: 'POST',
  headers: {
    'Content-Type': 'text/xml; charset=utf-8',
    'SOAPAction': 'https://transaction.elementexpress.com/TransactionSetup',
  },
  body: '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><TransactionSetup xmlns="https://transaction.elementexpress.com"><Credentials><AccountID>1333817</AccountID><AccountToken>BAA9ECA555F4681D94C3DA43F1A350ED84E516D918C203EF74D8BF3718B8928BB4C98F01</AccountToken><AcceptorID>364808758</AcceptorID></Credentials><Application><ApplicationID>22478</ApplicationID><ApplicationName>ellsworth.com</ApplicationName><ApplicationVersion>1.0.1</ApplicationVersion></Application><Terminal><TerminalID>01</TerminalID><TerminalType>2</TerminalType><CardholderPresentCode>7</CardholderPresentCode><CardInputCode>4</CardInputCode><CardPresentCode>3</CardPresentCode><CVVPresenceCode>2</CVVPresenceCode><MotoECICode>7</MotoECICode><TerminalCapabilityCode>5</TerminalCapabilityCode><TerminalEnvironmentCode>6</TerminalEnvironmentCode></Terminal><Transaction><TransactionAmount>65.40</TransactionAmount><MarketCode>3</MarketCode><ReferenceNumber>112</ReferenceNumber><TicketNumber>112</TicketNumber><DuplicateCheckDisableFlag>1</DuplicateCheckDisableFlag><DuplicateOverrideFlag>1</DuplicateOverrideFlag></Transaction><TransactionSetup><TransactionSetupMethod>2</TransactionSetupMethod><Device>0</Device><Embedded>0</Embedded><CVVRequired>1</CVVRequired><AutoReturn>1</AutoReturn><DeviceInputCode>0</DeviceInputCode><ReturnURL>http://localhost:3001/api/element-pay/callback</ReturnURL><ProcessTransactionTitle>Pay Now</ProcessTransactionTitle><CompanyName>Ellsworth Adhesives</CompanyName></TransactionSetup></TransactionSetup></soap:Body></soap:Envelope>',
}).then(r => r.text()).then(t => {
  const code = /<ExpressResponseCode>([^<]+)</.exec(t)?.[1];
  const msg = /<ExpressResponseMessage>([^<]+)</.exec(t)?.[1];
  const id = /<TransactionSetupID>([^<]+)</.exec(t)?.[1];
  console.log('Code:', code);
  console.log('Message:', msg);
  console.log('TransactionSetupID:', id || 'NOT FOUND');
}).catch(e => console.error('Error:', e.message));
