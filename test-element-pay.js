const { postTransactionSetup } = require('./server/elementPaySetup');

process.env.ELEMENT_PAY_ACCOUNT_ID = '1333817';
process.env.ELEMENT_PAY_ACCOUNT_TOKEN = 'BAA9ECA555F4681D94C3DA43F1A350ED84E516D918C203EF74D8BF3718B8928BB4C98F01';
process.env.ELEMENT_PAY_ACCEPTOR_ID = '364808758';
process.env.ELEMENT_PAY_APPLICATION_ID = '22478';
process.env.ELEMENT_PAY_APPLICATION_NAME = 'ellsworth.com';
process.env.ELEMENT_PAY_APPLICATION_VERSION = '1.0.1';
process.env.ELEMENT_PAY_TERMINAL_ID = '01';
process.env.ELEMENT_PAY_ENCRYPTION_STRING = 'ellsworth-secret-key-2026';
process.env.ELEMENT_PAY_TRANSACTION_URL = 'https://transaction.elementexpress.com/express.asmx';
process.env.APP_URL = 'http://localhost:3001';

const order = {
  id: 112,
  customer_id: 1001,
  total_inc_tax: '65.40',
  billing_address: {
    street_1: '123 Main Street',
    city: 'Cincinnati',
    state: 'OH',
    zip: '45209'
  }
};

console.log('Testing TransactionSetup...');
postTransactionSetup(order)
  .then(id => {
    console.log('TransactionSetupID:', id);
  })
  .catch(e => {
    console.error('Error:', e.message);
  });
