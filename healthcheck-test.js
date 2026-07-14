const body = `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><HealthCheck xmlns="https://transaction.elementexpress.com"><Credentials><AccountID>1333817</AccountID><AccountToken>BAA9ECA555F4681D94C3DA43F1A350ED84E516D918C203EF74D8BF3718B8928BB4C98F01</AccountToken><AcceptorID>364808758</AcceptorID></Credentials><Application><ApplicationID>22478</ApplicationID><ApplicationName>ellsworth.com</ApplicationName><ApplicationVersion>1.0.1</ApplicationVersion></Application></HealthCheck></soap:Body></soap:Envelope>`;

fetch('https://certtransaction.elementexpress.com/express.asmx', {
  method: 'POST',
  headers: {
    'Content-Type': 'text/xml; charset=utf-8',
    'SOAPAction': '"https://transaction.elementexpress.com/HealthCheck"',
  },
  body,
})
  .then(r => r.text())
  .then(t => console.log(t))
  .catch(e => console.error('FAILED:', e.message));
