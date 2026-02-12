const https = require('https');
const fs = require('fs');
const path = require('path');
const express = require('express');

const app = express();

// Serve static files
app.use(express.static(__dirname));

// Create self-signed certificate (you'll need to generate these first)
// Run these commands in terminal:
// openssl req -nodes -new -x509 -keyout server.key -out server.cert -days 365
const options = {
  key: fs.readFileSync('server.key'),
  cert: fs.readFileSync('server.cert')
};

https.createServer(options, app).listen(3000, () => {
  console.log('HTTPS Server running on https://localhost:3000');
  console.log('Access from other devices using: https://YOUR_LOCAL_IP:3000');
  console.log('Note: You\'ll need to accept the security warning about self-signed certificate');
});
