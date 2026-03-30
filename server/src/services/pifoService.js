/**
 * PIFO Queue Service — Piflow
 * Manages the in-memory Skip List singleton and exposes all queue operations.
 * This is the central engine between the API routes and the Skip List DSA.
 */

const SkipList = require('../ds/skipList');
const { rerankTask, rerankAll, calculateRank } = require('./rankEngine');

// Singleton Skip List instance — lives in Node.js process memory
const queue = new SkipList();

// Track current scheduling mode
let currentMode = 'LSTF';

function normalizeQueueTask(task, rankOverride) {
  if (!task) return null;

  const source = task._doc ? task._doc : task;
  const raw = typeof source.toObject === 'function'
    ? source.toObject({ depopulate: true, versionKey: false })
    : { ...source };

  const rankValue = Number.isFinite(rankOverride) ? rankOverride : Number(raw.rank);
  const deadlineValue = raw.deadline instanceof Date ? raw.deadline.toISOString() : raw.deadline;

  return {
    _id: raw._id,
    userId: raw.userId,
    title: raw.title ?? '',
    description: raw.description ?? '',
    deadline: deadlineValue ?? null,
    importance: Number(raw.importance ?? 0),
    estimatedTime: Number(raw.estimatedTime ?? 0),
    rank: Number.isFinite(rankValue) ? rankValue : 0,
    status: raw.status ?? 'pending',
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

/**
 * Seeds the Skip List from an array of MongoDB task documents on server start.
 * @param {Object[]} tasks - Array of task documents with rank field
 * @param {string} mode - Scheduling mode
 */
function initQueue(tasks, mode = 'LSTF') {
  queue.clear();
  currentMode = mode;

  // Sort before inserting to ensure stable ordering
  const sorted = [...tasks].sort((a, b) => a.rank - b.rank);
  for (const task of sorted) {
    const rank = rerankTask(task, mode);
    queue.insert(rank, normalizeQueueTask(task, rank));
  }

  console.log(`[PIFO] Queue initialized with ${queue.size()} tasks in ${mode} mode.`);
}

/**
 * The core PIFO "Push-In" operation.
 * Calculates rank for a new task and inserts it at the correct position.
 * @param {Object} task - Full task document from MongoDB
 * @param {string} [mode] - Override mode (defaults to currentMode)
 * @returns {number} the calculated rank
 */
function pushIn(task, mode) {
  const activeMode = mode || currentMode;
  const rank = calculateRank(task.deadline, task.importance, task.estimatedTime, activeMode);
  queue.insert(rank, normalizeQueueTask(task, rank));
  console.log(`[PIFO] Pushed task "${task.title}" with rank ${rank}`);
  return rank;
}

/**
 * Returns the head task (highest priority) without removing it.
 * @returns {Object|null}
 */
function peekHead() {
  const head = queue.getMin();
  return normalizeQueueTask(head, head?.rank);
}

/**
 * Removes and returns the head task (highest priority).
 * @returns {Object|null}
 */
function popHead() {
  return queue.extractMin();
}

/**
 * Removes a specific task from the Skip List by ID and rank.
 * If rank is not provided or incorrect, searches for the current rank first.
 * 
 * @param {string} taskId
 * @param {number} [rank] - Current rank of the task (optional; if incorrect, will be found)
 * @returns {boolean}
 */
function removeFromQueue(taskId, rank) {
  // If rank not provided or deletion fails with given rank, search for current rank
  if (!Number.isFinite(rank)) {
    rank = queue.findRankById(taskId);
    if (rank === null) {
      console.warn(`[PIFO] Task "${taskId}" not found in queue`);
      return false;
    }
  }

  const deleted = queue.delete(taskId, rank);
  if (deleted) {
    console.log(`[PIFO] Removed task "${taskId}" from queue (rank: ${rank})`);
  } else {
    // Rank was stale (reranking happened); try to find and delete with current rank
    const currentRank = queue.findRankById(taskId);
    if (currentRank !== null) {
      const retryDeleted = queue.delete(taskId, currentRank);
      if (retryDeleted) {
        console.log(`[PIFO] Removed task "${taskId}" from queue (current rank: ${currentRank}, stale was: ${rank})`);
        return true;
      }
    }
    console.warn(`[PIFO] Failed to remove task "${taskId}" with rank ${rank} — not found. Queue size: ${queue.size()}`);
  }
  return deleted;
}

/**
 * Returns all tasks in the queue sorted by rank (priority order).
 * @returns {Object[]}
 */
function getQueue() {
  return queue.toSortedArray().map((task) => normalizeQueueTask(task, task?.rank));
}

/**
 * Returns current queue size.
 * @returns {number}
 */
function getQueueSize() {
  return queue.size();
}

/**
 * Recalculates ranks for all tasks in the queue.
 * Applies Skip List updateRank for tasks whose rank has changed.
 * Returns the list of changed tasks (for socket emission).
 *
 * @param {string} [mode] - Scheduling mode override
 * @returns {{ taskId, oldRank, newRank }[]} list of rank changes
 */
function triggerRerank(mode) {
  const activeMode = mode || currentMode;
  currentMode = activeMode;

  const allTasks = queue.toSortedArray();
  const changes = rerankAll(allTasks, activeMode);

  for (const { taskId, oldRank, newRank, task } of changes) {
    queue.updateRank(taskId, oldRank, newRank, { ...task, rank: newRank });
  }

  if (changes.length > 0) {
    console.log(`[PIFO] Reranked ${changes.length} task(s) in ${activeMode} mode.`);
  }

  return changes;
}

/**
 * Switches the scheduling mode and immediately triggers a full rerank.
 * @param {string} mode - 'LSTF' | 'STRICT' | 'FAIR'
 * @returns {{ taskId, oldRank, newRank }[]} changes
 */
function switchMode(mode) {
  console.log(`[PIFO] Switching mode from ${currentMode} to ${mode}`);
  return triggerRerank(mode);
}

/**
 * Gets the current scheduling mode.
 * @returns {string}
 */
function getMode() {
  return currentMode;
}

module.exports = {
  initQueue,
  pushIn,
  peekHead,
  popHead,
  removeFromQueue,
  getQueue,
  getQueueSize,
  triggerRerank,
  switchMode,
  getMode,
};
