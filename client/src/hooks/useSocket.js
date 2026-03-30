import { useEffect } from 'react';
import { initSocket, onQueueUpdate, onHeadUpdate, disconnectSocket } from '../services/socketClient';
import useQueueStore from '../store/useQueueStore';

/**
 * Custom hook that initializes the Socket.io connection
 * and wires events directly into the Zustand store.
 * Call this once in the authenticated layout.
 *
 * @param {string|null} userId - The authenticated user's MongoDB ID
 */
export function useSocket(userId) {
  const setQueue = useQueueStore((s) => s.setQueue);
  const setHead = useQueueStore((s) => s.setHead);

  useEffect(() => {
    if (!userId) return;

    initSocket(userId);
    onQueueUpdate((tasks) => setQueue(tasks));
    onHeadUpdate((task) => setHead(task));

    return () => disconnectSocket();
  }, [userId, setQueue, setHead]);
}
