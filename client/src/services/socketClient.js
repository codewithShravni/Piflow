import { io } from 'socket.io-client';

let socket = null;

/**
 * Initializes Socket.io connection with user's JWT for room assignment.
 * @param {string} userId - The authenticated user's ID
 * @returns {Socket}
 */
export function initSocket(userId) {
  if (socket) socket.disconnect();

  // Connect to same origin — Vite proxies /socket.io → localhost:5000
  socket = io('/', {
    auth: { userId },
    withCredentials: true,
    path: '/socket.io',
  });

  socket.on('connect', () => console.log('[Socket] Connected:', socket.id));
  socket.on('disconnect', () => console.log('[Socket] Disconnected'));

  return socket;
}

/**
 * Subscribes to live queue update events.
 * @param {Function} callback - Called with updated task array
 */
export function onQueueUpdate(callback) {
  if (socket) socket.on('queue:update', callback);
}

/**
 * Subscribes to head task update events.
 * @param {Function} callback - Called with the new head task object
 */
export function onHeadUpdate(callback) {
  if (socket) socket.on('head:update', callback);
}

/**
 * Disconnects the socket (on logout).
 */
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
