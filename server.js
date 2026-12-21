const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(express.json());
app.use(cors());
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.url);
  next();
});

const PI_API_KEY = process.env.PI_API_KEY || 'YOUR_PI_API_KEY';
const PORT = process.env.PORT || 3000;
const SANDBOX = process.env.SANDBOX === 'true';

const PI_API_BASE = 'https://api.minepi.com';

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'Pi² backend running', sandbox: SANDBOX });
});

// Step 1: Approve a payment
app.post('/payments/approve', async (req, res) => {
  const { paymentId } = req.body;
  if (!paymentId) return res.status(400).json({ error: 'paymentId required' });

  try {
    const response = await axios.post(
      `${PI_API_BASE}/v2/payments/${paymentId}/approve`,
      {},
      { headers: { Authorization: `Key ${PI_API_KEY}` } }
    );
    console.log(`Payment approved: ${paymentId}`);
    res.json(response.data);
  } catch (err) {
    console.error('Approve error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to approve payment', details: err.response?.data });
  }
});

// Step 2: Complete a payment
app.post('/payments/complete', async (req, res) => {
  const { paymentId, txid } = req.body;
  if (!paymentId || !txid) return res.status(400).json({ error: 'paymentId and txid required' });

  try {
    const response = await axios.post(
      `${PI_API_BASE}/v2/payments/${paymentId}/complete`,
      { txid },
      { headers: { Authorization: `Key ${PI_API_KEY}` } }
    );
    console.log(`Payment completed: ${paymentId}, txid: ${txid}`);
    res.json(response.data);
  } catch (err) {
    console.error('Complete error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to complete payment', details: err.response?.data });
  }
});

// Step 3: Get payment status
app.get('/payments/:paymentId', async (req, res) => {
  const { paymentId } = req.params;

  try {
    const response = await axios.get(
      `${PI_API_BASE}/v2/payments/${paymentId}`,
      { headers: { Authorization: `Key ${PI_API_KEY}` } }
    );
    res.json(response.data);
  } catch (err) {
    console.error('Status error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to get payment', details: err.response?.data });
  }
});

// Incomplete payments handler
app.post('/payments/incomplete', async (req, res) => {
  const { payment } = req.body;
  if (!payment) return res.status(400).json({ error: 'payment required' });

  console.log('Incomplete payment found:', payment.identifier);

  try {
    if (payment.status.developer_approved && !payment.status.developer_completed) {
      const response = await axios.post(
        `${PI_API_BASE}/v2/payments/${payment.identifier}/complete`,
        { txid: payment.transaction?.txid },
        { headers: { Authorization: `Key ${PI_API_KEY}` } }
      );
      res.json({ action: 'completed', data: response.data });
    } else {
      res.json({ action: 'none_needed' });
    }
  } catch (err) {
    console.error('Incomplete handler error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to handle incomplete payment' });
  }
});

app.listen(PORT, () => {
  console.log(`Pi² backend running on port ${PORT} (sandbox: ${SANDBOX})`);
});
