/**
 * TerraTrace AI - Production Static Server
 * Binds to $PORT for Google Cloud Run container execution.
 */
"use strict";

const express = require('express');
const path = require('path');
const app = express();

const PORT = process.env.PORT || 8080;

// Serve static assets from root directory
app.use(express.static(path.join(__dirname)));

// Fallback all queries to index.html to support SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`[TerraTrace AI] Live server running on port ${PORT}`);
});
