require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');

const { initSocket } = require('./socket');
const pifoService = require('./services/pifoService');
const Task = require('./models/Task');
const taskRoutes = require('./routes/tasks');
const authRoutes = require('./routes/auth');

const app = express();
const server = http.createServer(app);

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json());

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', queue: pifoService.getQueueSize() }));

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ─── MongoDB + Server Bootstrap ───────────────────────────────────────────────
async function bootstrap() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('[DB] MongoDB connected');

    // Seed the Skip List from all pending/in-progress tasks
    const tasks = await Task.find({ status: { $ne: 'completed' } });
    pifoService.initQueue(tasks, 'LSTF');

    // Initialize Socket.io (must happen after pifoService is ready)
    initSocket(server, pifoService);

    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`[Server] Piflow running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Bootstrap Error]', err);
    process.exit(1);
  }
}

bootstrap();
