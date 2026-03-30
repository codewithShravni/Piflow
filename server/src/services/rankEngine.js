/**
 * Rank Engine — Piflow PIFO Scheduler
 * Implements: Rank = (D × w1) - (I × w2) + (T × w3)
 *
 * Scheduling Modes:
 *  LSTF   — Least Slack Time First (deadline-sensitive)
 *  STRICT — Pure importance ordering
 *  FAIR   — Balanced across all three factors
 */

const SCHEDULING_MODES = {
  LSTF: { w1: 2.0, w2: 1.0, w3: 0.5 },    // Deadline dominates
  STRICT: { w1: 0.5, w2: 2.5, w3: 0.1 },  // Importance dominates
  FAIR: { w1: 1.0, w2: 1.0, w3: 1.0 },    // Equal weighting
};

/**
 * Returns weight configuration for a given scheduling mode.
 * @param {'LSTF'|'STRICT'|'FAIR'} mode
 * @returns {{ w1: number, w2: number, w3: number }}
 */
function getWeights(mode = 'LSTF') {
  return SCHEDULING_MODES[mode] || SCHEDULING_MODES.LSTF;
}

/**
 * Calculates the PIFO rank for a task.
 * Lower rank = higher priority = closer to the head.
 *
 * Formula: Rank = (D × w1) - (I × w2) + (T × w3)
 *   D = hours until deadline (from now)
 *   I = importance (1–10, inverted so 10 = max priority)
 *   T = estimated time in hours
 *
 * @param {Date|string} deadline
 * @param {number} importance - 1 to 10
 * @param {number} estimatedTime - hours
 * @param {'LSTF'|'STRICT'|'FAIR'} mode
 * @returns {number} rank value
 */
function calculateRank(deadline, importance, estimatedTime, mode = 'LSTF') {
  const { w1, w2, w3 } = getWeights(mode);
  const now = Date.now();
  const deadlineMs = new Date(deadline).getTime();

  // D: hours remaining until deadline (can be negative if overdue — boosts priority further)
  const D = (deadlineMs - now) / (1000 * 60 * 60);

  // I: invert importance so that importance=10 gives lowest rank (highest priority)
  const I = 11 - importance;

  // T: estimated hours (more time needed = slightly lower priority)
  const T = estimatedTime;

  const rank = D * w1 - I * w2 + T * w3;

  // Round to 4 decimal places for stable comparisons
  return Math.round(rank * 10000) / 10000;
}

/**
 * Calculates slack time: (time until deadline) - (estimated time to complete).
 * Used in LSTF mode. Negative slack = overdue / critical.
 *
 * @param {Date|string} deadline
 * @param {number} estimatedTime - hours
 * @returns {number} slack in hours
 */
function getSlackTime(deadline, estimatedTime) {
  const now = Date.now();
  const deadlineMs = new Date(deadline).getTime();
  const hoursUntilDeadline = (deadlineMs - now) / (1000 * 60 * 60);
  return hoursUntilDeadline - estimatedTime;
}

/**
 * Recalculates the rank for a single task at the current timestamp.
 * @param {Object} task - Task document from MongoDB
 * @param {'LSTF'|'STRICT'|'FAIR'} mode
 * @returns {number} new rank
 */
function rerankTask(task, mode = 'LSTF') {
  return calculateRank(task.deadline, task.importance, task.estimatedTime, mode);
}

/**
 * Recalculates ranks for an array of tasks.
 * Returns only the tasks whose rank has changed significantly (> 0.001 delta).
 *
 * @param {Object[]} tasks - Array of task documents
 * @param {'LSTF'|'STRICT'|'FAIR'} mode
 * @returns {{ taskId: string, oldRank: number, newRank: number, task: Object }[]}
 */
function rerankAll(tasks, mode = 'LSTF') {
  const changes = [];

  for (const task of tasks) {
    const newRank = rerankTask(task, mode);
    const oldRank = task.rank;

    if (Math.abs(newRank - oldRank) > 0.001) {
      changes.push({
        taskId: String(task._id),
        oldRank,
        newRank,
        task: { ...task, rank: newRank },
      });
    }
  }

  return changes;
}

module.exports = {
  getWeights,
  calculateRank,
  getSlackTime,
  rerankTask,
  rerankAll,
  SCHEDULING_MODES,
};
