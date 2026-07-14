import React, { useState } from 'react';
import ElementPayIframe from '../components/ElementPayIframe';

// Mock order — in real app this comes from BigCommerce cart/order API
const MOCK_ORDER = {
  id: 112,
  customer_id: 1001,
  total_inc_tax: '65.40',
  total: '65.40',
  billing_address: {
    first_name: 'John',
    last_name: 'Doe',
    street_1: '1901 E Palm Valley Blvd',
    city: 'Anaheim',
    state: 'CA',
    zip: '92806',
    country: 'United States',
    email: 'john.doe@example.com',
  },
};

export default function CheckoutPage({ paymentStatus }) {
  const [paymentMethod, setPaymentMethod] = useState(null);

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.logo}>Ellsworth Adhesives</div>
      </div>

      <div style={styles.container}>
        {/* Left column */}
        <div style={styles.main}>
          {paymentStatus === 'failed' && (
            <div style={styles.errorBanner}>
              ⚠️ Payment failed. Please try again with a different card.
            </div>
          )}

          {/* Shipping info */}
          <div style={styles.section}>
            <div style={styles.sectionHeader}>
              <span style={styles.sectionTitle}>Shipping</span>
              <button style={styles.editBtn}>Edit</button>
            </div>
            <div style={styles.addressBox}>
              <div>{MOCK_ORDER.billing_address.first_name} {MOCK_ORDER.billing_address.last_name}</div>
              <div>{MOCK_ORDER.billing_address.street_1}</div>
              <div>Midway, Alabama, 36053</div>
            </div>
          </div>

          {/* Tax Exemption */}
          <div style={styles.section}>
            <div style={styles.sectionHeader}>
              <span style={styles.sectionTitle}>Tax Exemption</span>
              <button style={styles.editBtn}>Edit</button>
            </div>
          </div>

          {/* Payment */}
          <div style={styles.section}>
            <div style={styles.sectionTitle}>Payment</div>

            {/* PO Option */}
            <div
              style={{
                ...styles.paymentOption,
                border: paymentMethod === 'po'
                  ? '2px solid #0059a9'
                  : '1px solid #e0e0e0',
              }}
              onClick={() => setPaymentMethod('po')}
            >
              <div style={styles.radioRow}>
                <div style={{
                  ...styles.radio,
                  border: paymentMethod === 'po' ? '2px solid #0059a9' : '2px solid #ccc',
                }}>
                  {paymentMethod === 'po' && <div style={styles.radioDot} />}
                </div>
                <span style={styles.paymentLabel}>PO</span>
              </div>
            </div>

            {/* Credit Card Option */}
            <div
              style={{
                ...styles.paymentOption,
                border: paymentMethod === 'credit_card'
                  ? '2px solid #0059a9'
                  : '1px solid #e0e0e0',
                marginTop: '8px',
              }}
              onClick={() => setPaymentMethod('credit_card')}
            >
              <div style={styles.radioRow}>
                <div style={{
                  ...styles.radio,
                  border: paymentMethod === 'credit_card' ? '2px solid #0059a9' : '2px solid #ccc',
                }}>
                  {paymentMethod === 'credit_card' && <div style={styles.radioDot} />}
                </div>
                <span style={styles.paymentLabel}>Credit Card</span>
              </div>

              {/* Element Pay iframe — shown when Credit Card is selected */}
              {paymentMethod === 'credit_card' && (
                <ElementPayIframe order={MOCK_ORDER} />
              )}
            </div>

            {/* PO Number field */}
            <div style={styles.field}>
              <label style={styles.fieldLabel}>
                PO Number / Reference Number <span style={styles.optional}>(Optional)</span>
              </label>
              <input type="text" style={styles.input} />
            </div>

            {/* Terms */}
            <div style={styles.termsRow}>
              <input type="checkbox" id="terms" style={{ marginRight: '8px' }} />
              <label htmlFor="terms" style={styles.termsText}>
                By submitting this order, I agree to the{' '}
                <a href="#" style={styles.link}>Terms & Conditions of Sale</a>
                {' '}and that such order is subject to the{' '}
                <a href="#" style={styles.link}>Web Ordering Guidelines</a>.
                {' '}I acknowledge the product(s) are for industrial purposes only.
              </label>
            </div>

            {/* Pay Now button — only shown for PO */}
            {paymentMethod === 'po' && (
              <button style={styles.payBtn}>Pay Now</button>
            )}
          </div>
        </div>

        {/* Right column — Order Summary */}
        <div style={styles.summary}>
          <div style={styles.summaryTitle}>Order Summary</div>
          <div style={styles.summaryRow}>
            <span>Tax</span>
            <span>$4.16</span>
          </div>
          <div style={styles.summaryDivider} />
          <div style={styles.summaryTotal}>
            <span>Total (USD)</span>
            <span style={styles.totalAmount}>${MOCK_ORDER.total_inc_tax}</span>
          </div>
          <div style={styles.summaryNote}>Estimated shipping shown</div>
          <div style={styles.summaryNote}>Final costs will be calculated at the time of shipping.</div>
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
  logo: {
    color: '#fff',
    fontSize: '20px',
    fontWeight: '700',
  },
  container: {
    maxWidth: '1100px',
    margin: '0 auto',
    padding: '32px 16px',
    display: 'flex',
    gap: '32px',
    alignItems: 'flex-start',
  },
  main: { flex: 1 },
  section: {
    backgroundColor: '#fff',
    borderRadius: '8px',
    padding: '20px 24px',
    marginBottom: '16px',
    border: '1px solid #e0e0e0',
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
  },
  sectionTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#0F2133',
  },
  editBtn: {
    background: 'none',
    border: 'none',
    color: '#0059a9',
    cursor: 'pointer',
    fontSize: '14px',
  },
  addressBox: {
    fontSize: '14px',
    color: '#546e7a',
    lineHeight: '1.6',
  },
  paymentOption: {
    borderRadius: '8px',
    padding: '16px',
    cursor: 'pointer',
    transition: 'border-color 0.2s',
    backgroundColor: '#fff',
  },
  radioRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  radio: {
    width: '18px',
    height: '18px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#0059a9',
  },
  paymentLabel: {
    fontSize: '15px',
    fontWeight: '500',
    color: '#0F2133',
  },
  field: { marginTop: '16px' },
  fieldLabel: {
    display: 'block',
    fontSize: '13px',
    fontWeight: '500',
    color: '#0F2133',
    marginBottom: '6px',
  },
  optional: { color: '#90a4ae', fontWeight: '400' },
  input: {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #e0e0e0',
    borderRadius: '4px',
    fontSize: '14px',
    outline: 'none',
  },
  termsRow: {
    display: 'flex',
    alignItems: 'flex-start',
    marginTop: '16px',
    fontSize: '13px',
  },
  termsText: { color: '#546e7a', lineHeight: '1.5' },
  link: { color: '#0059a9' },
  payBtn: {
    width: '100%',
    padding: '14px',
    backgroundColor: '#0059a9',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '18px',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '16px',
  },
  summary: {
    width: '320px',
    backgroundColor: '#fff',
    borderRadius: '8px',
    padding: '24px',
    border: '1px solid #e0e0e0',
    position: 'sticky',
    top: '32px',
  },
  summaryTitle: {
    fontSize: '16px',
    fontWeight: '600',
    marginBottom: '16px',
    color: '#0F2133',
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '14px',
    color: '#546e7a',
    marginBottom: '8px',
  },
  summaryDivider: {
    borderTop: '1px solid #e0e0e0',
    margin: '12px 0',
  },
  summaryTotal: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '15px',
    fontWeight: '600',
    color: '#0F2133',
    marginBottom: '8px',
  },
  totalAmount: {
    fontSize: '20px',
    fontWeight: '700',
  },
  summaryNote: {
    fontSize: '12px',
    color: '#90a4ae',
    textAlign: 'right',
    marginTop: '4px',
  },
  errorBanner: {
    backgroundColor: '#ffebee',
    color: '#c62828',
    padding: '12px 16px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '14px',
  },
};
