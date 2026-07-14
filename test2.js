const fs = require('fs');
process.env.ELEMENT_PAY_ACCOUNT_ID='1333817';
process.env.ELEMENT_PAY_ACCOUNT_TOKEN='BAA9ECA555F4681D94C3DA43F1A350ED84E516D918C203EF74D8BF3718B8928BB4C98F01';
process.env.ELEMENT_PAY_ACCEPTOR_ID='364808758';
process.env.ELEMENT_PAY_APPLICATION_ID='22478';
process.env.ELEMENT_PAY_APPLICATION_NAME='ellsworth.com';
process.env.ELEMENT_PAY_APPLICATION_VERSION='1.0.1';
process.env.ELEMENT_PAY_TERMINAL_ID='01';
process.env.ELEMENT_PAY_ENCRYPTION_STRING='ellsworth-secret-key-2026';
process.env.ELEMENT_PAY_TRANSACTION_URL='https://transaction.elementexpress.com/express.asmx';
process.env.APP_URL='http://localhost:3001';

fetch('https://transaction.elementexpress.com/express.asmx', {
  method: 'POST',
  headers: {
    'Content-Type': 'text/xml; charset=utf-8',
    'SOAPAction': 'https://transaction.elementexpress.com/TransactionSetup',
  },
  body: '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><TransactionSetup xmlns="https://transaction.elementexpress.com"><Credentials><AccountID>1333817</AccountID><AccountToken>BAA9ECA555F4681D94C3DA43F1A350ED84E516D918C203EF74D8BF3718B8928BB4C98F01</AccountToken><AcceptorID>364808758</AcceptorID></Credentials><Application><ApplicationID>22478</ApplicationID><ApplicationName>ellsworth.com</ApplicationName><ApplicationVersion>1.0.1</ApplicationVersion></Application><Terminal><TerminalID>01</TerminalID><CardholderPresentCode>7</CardholderPresentCode><CardInputCode>4</CardInputCode><CardPresentCode>3</CardPresentCode><CVVPresenceCode>2</CVVPresenceCode><MotoECICode>7</MotoECICode><TerminalCapabilityCode>5</TerminalCapabilityCode><TerminalEnvironmentCode>6</TerminalEnvironmentCode><TerminalType>2</TerminalType></Terminal><Transaction><TransactionAmount>65.40</TransactionAmount><MarketCode>3</MarketCode><ReferenceNumber>112</ReferenceNumber><TicketNumber>112</TicketNumber></Transaction><TransactionSetup><TransactionSetupMethod>2</TransactionSetupMethod><Embedded>0</Embedded><CVVRequired>1</CVVRequired><AutoReturn>1</AutoReturn><ReturnURL>http://localhost:3001/api/element-pay/callback</ReturnURL><ProcessTransactionTitle>Pay Now</ProcessTransactionTitle></TransactionSetup></TransactionSetup></soap:Body></soap:Envelope>',
}).then(r => r.text()).then(t => {
  fs.writeFileSync('response.txt', t);
  console.log('Written to response.txt');
}).catch(e => {
  fs.writeFileSync('response.txt', e.message);
  console.log('Error written to response.txt');
});
