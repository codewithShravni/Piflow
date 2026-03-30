const SkipList = require('../ds/skipList');

describe('SkipList', () => {
  let sl;

  beforeEach(() => {
    sl = new SkipList();
  });

  // ── Insertion ──────────────────────────────────────────────────────────────
  describe('insert', () => {
    test('inserts a single task and size becomes 1', () => {
      sl.insert(5.0, { _id: 'task1', title: 'Task A' });
      expect(sl.size()).toBe(1);
    });

    test('inserts multiple tasks and maintains ascending rank order', () => {
      sl.insert(10.0, { _id: 'task3', title: 'Low Priority' });
      sl.insert(1.0, { _id: 'task1', title: 'High Priority' });
      sl.insert(5.0, { _id: 'task2', title: 'Medium Priority' });

      const arr = sl.toSortedArray();
      expect(arr[0].rank).toBe(1.0);
      expect(arr[1].rank).toBe(5.0);
      expect(arr[2].rank).toBe(10.0);
    });

    test('correctly handles negative ranks (overdue tasks)', () => {
      sl.insert(-5.0, { _id: 'overdue', title: 'Overdue Task' });
      sl.insert(3.0, { _id: 'normal', title: 'Normal Task' });

      const arr = sl.toSortedArray();
      expect(arr[0]._id).toBe('overdue');
    });
  });

  // ── getMin ─────────────────────────────────────────────────────────────────
  describe('getMin', () => {
    test('returns null on empty list', () => {
      expect(sl.getMin()).toBeNull();
    });

    test('always returns the task with the lowest rank', () => {
      sl.insert(7.0, { _id: 't1', title: 'T1' });
      sl.insert(2.0, { _id: 't2', title: 'T2' });
      sl.insert(9.0, { _id: 't3', title: 'T3' });

      expect(sl.getMin()._id).toBe('t2');
    });
  });

  // ── delete ─────────────────────────────────────────────────────────────────
  describe('delete', () => {
    test('deletes an existing task and reduces size', () => {
      sl.insert(3.0, { _id: 'del1', title: 'Delete Me' });
      sl.insert(5.0, { _id: 'keep1', title: 'Keep Me' });

      const result = sl.delete('del1', 3.0);
      expect(result).toBe(true);
      expect(sl.size()).toBe(1);
      expect(sl.getMin()._id).toBe('keep1');
    });

    test('returns false when task not found', () => {
      sl.insert(3.0, { _id: 'exists', title: 'Exists' });
      const result = sl.delete('ghost', 3.0);
      expect(result).toBe(false);
    });

    test('can delete the only task, leaving empty list', () => {
      sl.insert(1.0, { _id: 'solo', title: 'Solo' });
      sl.delete('solo', 1.0);
      expect(sl.size()).toBe(0);
      expect(sl.getMin()).toBeNull();
    });
  });

  // ── extractMin ─────────────────────────────────────────────────────────────
  describe('extractMin', () => {
    test('removes and returns the top priority task', () => {
      sl.insert(2.0, { _id: 'head', title: 'Head' });
      sl.insert(8.0, { _id: 'tail', title: 'Tail' });

      const head = sl.extractMin();
      expect(head._id).toBe('head');
      expect(sl.size()).toBe(1);
      expect(sl.getMin()._id).toBe('tail');
    });

    test('returns null on empty list', () => {
      expect(sl.extractMin()).toBeNull();
    });
  });

  // ── updateRank ─────────────────────────────────────────────────────────────
  describe('updateRank', () => {
    test('re-positions a task after rank update', () => {
      sl.insert(10.0, { _id: 'task1', title: 'Task 1' });
      sl.insert(5.0, { _id: 'task2', title: 'Task 2' });

      // task1 had rank 10, now urgent → rank 1
      sl.updateRank('task1', 10.0, 1.0, { _id: 'task1', title: 'Task 1' });

      expect(sl.getMin()._id).toBe('task1');
    });

    test('returns false if old rank/taskId not found', () => {
      sl.insert(5.0, { _id: 'task1', title: 'Task 1' });
      const result = sl.updateRank('ghost', 99.0, 1.0, { _id: 'ghost' });
      expect(result).toBe(false);
    });
  });

  // ── toSortedArray ──────────────────────────────────────────────────────────
  describe('toSortedArray', () => {
    test('returns empty array for empty list', () => {
      expect(sl.toSortedArray()).toEqual([]);
    });

    test('returns tasks in ascending rank order', () => {
      const tasks = [
        { _id: 'c', rank: 15 },
        { _id: 'a', rank: 1 },
        { _id: 'b', rank: 8 },
      ];
      tasks.forEach((t) => sl.insert(t.rank, t));

      const sorted = sl.toSortedArray();
      expect(sorted.map((t) => t._id)).toEqual(['a', 'b', 'c']);
    });
  });

  // ── Edge Cases ─────────────────────────────────────────────────────────────
  describe('edge cases', () => {
    test('handles 100 insertions and maintains correct order', () => {
      const tasks = Array.from({ length: 100 }, (_, i) => ({
        _id: `task${i}`,
        title: `Task ${i}`,
      }));

      // Insert in random order
      const shuffled = [...tasks].sort(() => Math.random() - 0.5);
      shuffled.forEach((t, i) => sl.insert(i + 1, t));

      expect(sl.size()).toBe(100);
      const arr = sl.toSortedArray();
      for (let i = 0; i < arr.length - 1; i++) {
        expect(arr[i].rank).toBeLessThanOrEqual(arr[i + 1].rank);
      }
    });

    test('clear() resets to empty', () => {
      sl.insert(1.0, { _id: 't1', title: 'T1' });
      sl.insert(2.0, { _id: 't2', title: 'T2' });
      sl.clear();
      expect(sl.size()).toBe(0);
      expect(sl.getMin()).toBeNull();
    });
  });
});
