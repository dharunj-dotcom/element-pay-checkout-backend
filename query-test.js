const body = `<TransactionQuery xmlns="https://reporting.elementexpress.com"><Credentials><AccountID>1333817</AccountID><AccountToken>BAA9ECA555F4681D94C3DA43F1A350ED84E516D918C203EF74D8BF3718B8928BB4C98F01</AccountToken><AcceptorID>364808758</AcceptorID></Credentials><Application><ApplicationID>22478</ApplicationID><ApplicationName>ellsworth.com</ApplicationName><ApplicationVersion>1.0.1</ApplicationVersion></Application><Parameters><TransactionSetupID>03A25616-A950-4FEA-8AA9-AD8264729B7C</TransactionSetupID></Parameters></TransactionQuery>`;

fetch('https://certreporting.elementexpress.com/', {
  method: 'POST',
  headers: { 'Content-Type': 'text/xml; charset=utf-8' },
  body,
})
  .then(r => r.text())
  .then(t => console.log(t))
  .catch(e => console.error('FAILED:', e.message));
