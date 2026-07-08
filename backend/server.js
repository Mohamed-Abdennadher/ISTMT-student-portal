import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Setup __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from backend/.env
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Request Logging Middleware
app.use((req, res, next) => {
  const start = Date.now();
  console.log(`\n[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  if (Object.keys(req.body).length > 0) {
    console.log('Body:', JSON.stringify(req.body, null, 2));
  }
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - Status: ${res.statusCode} - ${duration}ms`);
  });
  
  next();
});
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

import authRoutes from './routes/auth.js';
import studentsRoutes from './routes/students.js';
import inscriptionsRoutes from './routes/inscriptions.js';
import schedulesRoutes from './routes/schedules.js';
import resultsRoutes from './routes/results.js';
import coursesRoutes from './routes/courses.js';
import absencesRoutes from './routes/absences.js';
import libraryRoutes from './routes/library.js';
import reclamationRoutes from './routes/reclamation.js';
import adminRoutes from './routes/admin.js';
import announcementsRoutes from './routes/announcements.js';  
app.use('/api/auth', authRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/inscriptions', inscriptionsRoutes);
app.use('/api/schedules', schedulesRoutes);
app.use('/api/results', resultsRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api/absences', absencesRoutes);
app.use('/api/library', libraryRoutes);
app.use('/api/reclamations', reclamationRoutes);
app.use('/api/announcements', announcementsRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'ISTMT Student Portal API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(`\n[${new Date().toISOString()}] ERROR on ${req.method} ${req.originalUrl}:`);
  console.error('Error Details:', err);
  res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
