/**
 * Socket.io Layer — Piflow
 * Manages real-time queue updates and the 30-second rerank interval.
 */

let _io = null;
let _rerankInterval = null;

/**
 * Initializes Socket.io on the HTTP server.
 * Must be called once during server startup.
 * @param {http.Server} server
 * @param {Object} pifoService
 */
function initSocket(server, pifoService) {
  const { Server } = require('socket.io');

  _io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  _io.on('connection', (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    const { userId } = socket.handshake.auth;
    if (userId) {
      socket.join(userId); // Each user gets their own room
      // Send the current queue immediately on connect
      socket.emit('queue:update', pifoService.getQueue());
      socket.emit('head:update', pifoService.peekHead());
    }

    socket.on('disconnect', () => handleDisconnect(socket));
  });

  // Start the automatic rerank interval
  startRerankInterval(pifoService);

  console.log('[Socket] Socket.io initialized.');
  return _io;
}

/**
 * Emits the updated queue to a specific user's room.
 * @param {string} userId
 * @param {Object[]} queue
 */
function emitQueueUpdate(userId, queue) {
  if (_io) {
    _io.to(userId).emit('queue:update', queue);
  }
}

/**
 * Emits the current head task to a specific user's room.
 * @param {string} userId
 * @param {Object|null} task
 */
function emitHeadUpdate(userId, task) {
  if (_io) {
    _io.to(userId).emit('head:update', task);
  }
}

/**
 * Starts a recurring rerank interval (default: every 30 seconds).
 * On each tick: recalculates ranks, updates Skip List, broadcasts to all rooms.
 * @param {Object} pifoService
 */
function startRerankInterval(pifoService) {
  const intervalMs = parseInt(process.env.RERANK_INTERVAL_MS || '30000', 10);

  _rerankInterval = setInterval(() => {
    const changes = pifoService.triggerRerank();

    if (changes.length > 0 && _io) {
      // Broadcast to all connected rooms
      const sockets = _io.sockets.sockets;
      const rooms = new Set();
      sockets.forEach((s) => {
        const userId = s.handshake.auth?.userId;
        if (userId && !rooms.has(userId)) {
          rooms.add(userId);
          emitQueueUpdate(userId, pifoService.getQueue());
          emitHeadUpdate(userId, pifoService.peekHead());
        }
      });
    }
  }, intervalMs);

  console.log(`[Socket] Rerank interval started — every ${intervalMs / 1000}s`);
}

/**
 * Handles client disconnect cleanup.
 * @param {Socket} socket
 */
function handleDisconnect(socket) {
  console.log(`[Socket] Client disconnected: ${socket.id}`);
}

/**
 * Stops the rerank interval (used in tests or graceful shutdown).
 */
function stopRerankInterval() {
  if (_rerankInterval) {
    clearInterval(_rerankInterval);
    _rerankInterval = null;
  }
}

module.exports = {
  initSocket,
  emitQueueUpdate,
  emitHeadUpdate,
  startRerankInterval,
  stopRerankInterval,
  handleDisconnect,
};
