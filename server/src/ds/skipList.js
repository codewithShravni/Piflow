/**
 * Skip List Implementation for Piflow PIFO Scheduler
 * Ordered ascending by `rank` (lower rank = higher priority)
 * Provides O(log N) insert, delete, search operations
 */

const MAX_LEVEL = 16;
const P = 0.5; // Probability factor for level generation

class SkipListNode {
  constructor(rank, task, level) {
    this.rank = rank;
    this.task = task; // { _id, title, ...taskFields }
    this.forward = new Array(level + 1).fill(null);
  }
}

class SkipList {
  constructor() {
    // Sentinel header node with -Infinity rank
    this.header = new SkipListNode(-Infinity, null, MAX_LEVEL);
    this.level = 0; // Current highest level in use
    this._size = 0;
  }

  /**
   * Generates a random level for a new node using geometric distribution.
   * @returns {number} level between 0 and MAX_LEVEL
   */
  randomLevel() {
    let lvl = 0;
    while (Math.random() < P && lvl < MAX_LEVEL) {
      lvl++;
    }
    return lvl;
  }

  /**
   * Inserts a task into the Skip List at the correct rank position.
   * @param {number} rank - Calculated PIFO rank (lower = higher priority)
   * @param {Object} task - Full task object (must have _id field)
   */
  insert(rank, task) {
    const update = new Array(MAX_LEVEL + 1).fill(null);
    let current = this.header;

    // Find insertion point from top level down
    for (let i = this.level; i >= 0; i--) {
      while (current.forward[i] !== null && current.forward[i].rank < rank) {
        current = current.forward[i];
      }
      update[i] = current;
    }

    const newLevel = this.randomLevel();

    // If new node's level is higher than current max, update header pointers
    if (newLevel > this.level) {
      for (let i = this.level + 1; i <= newLevel; i++) {
        update[i] = this.header;
      }
      this.level = newLevel;
    }

    const newNode = new SkipListNode(rank, task, newLevel);

    // Splice node into each level
    for (let i = 0; i <= newLevel; i++) {
      newNode.forward[i] = update[i].forward[i];
      update[i].forward[i] = newNode;
    }

    this._size++;
  }

  /**
   * Finds a task by ID and returns its current rank.
   * @param {string} taskId - MongoDB ObjectId string
   * @returns {number|null} current rank or null if not found
   */
  findRankById(taskId) {
    const array = this.toSortedArray();
    const task = array.find((t) => String(t._id) === String(taskId));
    return task ? task.rank : null;
  }

  /**
   * Deletes a task node by its taskId and known rank.
   * @param {string} taskId - MongoDB ObjectId string
   * @param {number} rank - The task's current rank (needed to locate node)
   * @returns {boolean} true if deleted, false if not found
   */
  delete(taskId, rank) {
    const update = new Array(MAX_LEVEL + 1).fill(null);
    let current = this.header;

    for (let i = this.level; i >= 0; i--) {
      while (
        current.forward[i] !== null &&
        (current.forward[i].rank < rank ||
          (current.forward[i].rank === rank &&
            String(current.forward[i].task._id) !== String(taskId)))
      ) {
        current = current.forward[i];
      }
      update[i] = current;
    }

    current = current.forward[0];

    if (current === null || String(current.task._id) !== String(taskId)) {
      return false; // Node not found
    }

    // Unlink node from all levels
    for (let i = 0; i <= this.level; i++) {
      if (update[i].forward[i] !== current) break;
      update[i].forward[i] = current.forward[i];
    }

    // Trim levels if they are now empty
    while (this.level > 0 && this.header.forward[this.level] === null) {
      this.level--;
    }

    this._size--;
    return true;
  }

  /**
   * Searches for a node by exact rank. Returns first match.
   * @param {number} rank
   * @returns {SkipListNode|null}
   */
  search(rank) {
    let current = this.header;
    for (let i = this.level; i >= 0; i--) {
      while (current.forward[i] !== null && current.forward[i].rank < rank) {
        current = current.forward[i];
      }
    }
    current = current.forward[0];
    if (current !== null && current.rank === rank) return current;
    return null;
  }

  /**
   * Returns the task with the lowest rank (highest priority) — O(1).
   * @returns {Object|null} task object or null if empty
   */
  getMin() {
    const head = this.header.forward[0];
    return head ? head.task : null;
  }

  /**
   * Removes and returns the task with the lowest rank.
   * @returns {Object|null}
   */
  extractMin() {
    const head = this.header.forward[0];
    if (!head) return null;
    this.delete(String(head.task._id), head.rank);
    return head.task;
  }

  /**
   * Updates a task's rank by deleting and re-inserting.
   * @param {string} taskId
   * @param {number} oldRank
   * @param {number} newRank
   * @param {Object} updatedTask - Updated task object
   * @returns {boolean}
   */
  updateRank(taskId, oldRank, newRank, updatedTask) {
    const deleted = this.delete(taskId, oldRank);
    if (!deleted) return false;
    this.insert(newRank, updatedTask);
    return true;
  }

  /**
   * Traverses level-0 linked list and returns all tasks in rank order.
   * @returns {Object[]} Array of task objects sorted by rank ascending
   */
  toSortedArray() {
    const result = [];
    let current = this.header.forward[0];
    while (current !== null) {
      result.push({ ...current.task, rank: current.rank });
      current = current.forward[0];
    }
    return result;
  }

  /**
   * Returns the number of tasks in the Skip List.
   * @returns {number}
   */
  size() {
    return this._size;
  }

  /**
   * Clears all nodes from the Skip List.
   */
  clear() {
    this.header = new SkipListNode(-Infinity, null, MAX_LEVEL);
    this.level = 0;
    this._size = 0;
  }
}

module.exports = SkipList;
