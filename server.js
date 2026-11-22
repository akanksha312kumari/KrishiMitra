const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const { connectDB } = require('./config/db');
const seedDatabase = require('./seed/seedDatabase');
const apiRoutes = require('./routes/api');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'static')));

// Mount API Router
app.use('/api', apiRoutes);

// Fallback index route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'static', 'index.html'));
});

// Initialize DB and start server
async function startServer() {
  await connectDB();
  await seedDatabase();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(`🌱 KrishiMitra Q&A Decision Tree Server Running!`);
    console.log(`📍 Local URL:  http://127.0.0.1:${PORT}`);
    console.log(`⚙️ Backend Stack: Node.js + Express.js + MongoDB`);
    console.log(`=======================================================`);
  });
}

startServer();
