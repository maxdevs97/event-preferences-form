const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { google } = require('googleapis');

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static('public'));

// Google Sheets setup
const SPREADSHEET_ID = '1CgiIKJB_ydcK5RlaHR3ZhgbLDlgkoLVmeJi5fuzVCzU';

// Parse credentials from environment
let credentials;
if (process.env.GOOGLE_SERVICE_ACCOUNT_B64) {
  const decoded = Buffer.from(process.env.GOOGLE_SERVICE_ACCOUNT_B64, 'base64').toString('utf8');
  credentials = JSON.parse(decoded);
} else if (process.env.GOOGLE_SERVICE_ACCOUNT) {
  credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT);
} else {
  throw new Error('Missing Google service account credentials');
}

async function appendToSheet(data) {
  const auth = new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    subject: 'max@sheragency.com'
  });

  const sheets = google.sheets({ version: 'v4', auth });

  const timestamp = new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' });
  
  const values = [[
    timestamp,
    data.fajita,
    data.alcohol,
    data.boat,
    data.dietary || '',
    data.tshirt || '',
    data.email || ''
  ]];

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: 'A:G',
    valueInputOption: 'RAW',
    requestBody: { values }
  });
}

// Routes
app.post('/submit', async (req, res) => {
  try {
    await appendToSheet(req.body);
    res.json({ success: true, message: 'Response submitted successfully!' });
  } catch (error) {
    console.error('Error submitting to sheet:', error);
    res.status(500).json({ success: false, message: 'Error submitting response' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
