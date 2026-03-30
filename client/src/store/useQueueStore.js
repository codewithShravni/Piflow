import { create } from 'zustand';

const useQueueStore = create((set, get) => ({
  // ── State ─────────────────────────────────────────────────────────────────
  queue: [],
  head: null,
  mode: 'LSTF',
  user: null,
  loading: false,
  error: null,

  // ── Setters (called by socket events) ────────────────────────────────────
  setQueue: (tasks) => set({ queue: tasks }),
  setHead: (task) => set({ head: task }),
  setMode: (mode) => set({ mode }),
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  // ── Optimistic updates ────────────────────────────────────────────────────
  optimisticAdd: (task) =>
    set((state) => ({
      queue: [...state.queue, task].sort((a, b) => a.rank - b.rank),
    })),

  optimisticRemove: (id) =>
    set((state) => {
      const isHeadTask = state.head && String(state.head._id) === String(id);
      return {
        queue: state.queue.filter((t) => String(t._id) !== String(id)),
        head: isHeadTask ? null : state.head,
      };
    }),

  // ── Auth helpers ─────────────────────────────────────────────────────────
  logout: () => {
    localStorage.removeItem('piflow_token');
    localStorage.removeItem('piflow_user');
    set({ queue: [], head: null, user: null, mode: 'LSTF' });
  },
}));

export default useQueueStore;
