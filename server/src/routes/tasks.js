const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const User = require('../models/User');
const { verifyToken } = require('../middleware/auth');
const pifoService = require('../services/pifoService');
const { rerankTask } = require('../services/rankEngine');
const { emitQueueUpdate, emitHeadUpdate } = require('../socket');

// All routes require authentication
router.use(verifyToken);

/**
 * POST /api/tasks
 * Creates a new task, inserts into Skip List, saves to MongoDB.
 */
router.post('/', async (req, res) => {
  try {
    const { title, description, deadline, importance, estimatedTime } = req.body;
    const user = await User.findById(req.userId);

    const task = new Task({
      userId: req.userId,
      title,
      description,
      deadline,
      importance,
      estimatedTime,
    });

    // Calculate the PIFO rank before saving
    const rank = pifoService.pushIn(task, user.schedulingMode);
    task.rank = rank;

    await task.save();

    // Emit updated queue via WebSocket
    const queue = pifoService.getQueue();
    emitQueueUpdate(String(req.userId), queue);
    emitHeadUpdate(String(req.userId), pifoService.peekHead());

    res.status(201).json({ success: true, task });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * GET /api/tasks
 * Returns all of the user's tasks from MongoDB (for history/stats page).
 */
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.userId }).sort({ rank: 1 });
    res.json({ success: true, tasks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/tasks/queue
 * Returns the live in-memory PIFO queue (Skip List → sorted array).
 */
router.get('/queue', (req, res) => {
  try {
    const queue = pifoService.getQueue();
    res.json({ success: true, queue, size: queue.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/tasks/head
 * Returns the current head of the PIFO (highest priority task).
 */
router.get('/head', (req, res) => {
  try {
    const head = pifoService.peekHead();
    res.json({ success: true, head });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PUT /api/tasks/:id
 * Updates a task's fields, recalculates rank, updates Skip List.
 */
router.put('/:id', async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.userId });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const user = await User.findById(req.userId);
    const oldRank = task.rank;

    // Apply updates
    const { title, description, deadline, importance, estimatedTime } = req.body;
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (deadline !== undefined) task.deadline = deadline;
    if (importance !== undefined) task.importance = importance;
    if (estimatedTime !== undefined) task.estimatedTime = estimatedTime;

    // Recalculate rank
    const newRank = rerankTask(task, user.schedulingMode);
    task.rank = newRank;
    await task.save();

    // Update Skip List
    pifoService.removeFromQueue(String(task._id), oldRank);
    pifoService.pushIn(task, user.schedulingMode);

    const queue = pifoService.getQueue();
    emitQueueUpdate(String(req.userId), queue);
    emitHeadUpdate(String(req.userId), pifoService.peekHead());

    res.json({ success: true, task });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * DELETE /api/tasks/:id
 * Removes task from MongoDB and Skip List.
 */
router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    pifoService.removeFromQueue(String(task._id), task.rank);

    const queue = pifoService.getQueue();
    emitQueueUpdate(String(req.userId), queue);
    emitHeadUpdate(String(req.userId), pifoService.peekHead());

    res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/tasks/:id/complete
 * Marks task as completed, records completionLatency, removes from queue.
 */
router.patch('/:id/complete', async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.userId });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const now = new Date();
    const createdAt = new Date(task.createdAt);
    const latencyHours = (now - createdAt) / (1000 * 60 * 60);

    task.status = 'completed';
    task.completedAt = now;
    task.completionLatency = Math.round(latencyHours * 100) / 100;
    await task.save();

    pifoService.removeFromQueue(String(task._id), task.rank);

    const queue = pifoService.getQueue();
    emitQueueUpdate(String(req.userId), queue);
    emitHeadUpdate(String(req.userId), pifoService.peekHead());

    res.json({ success: true, task });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/tasks/mode
 * Switches scheduling mode and triggers a full queue rerank.
 */
router.patch('/mode', async (req, res) => {
  try {
    const { mode } = req.body;
    if (!['LSTF', 'STRICT', 'FAIR'].includes(mode)) {
      return res.status(400).json({ error: 'Invalid mode. Use LSTF, STRICT, or FAIR.' });
    }

    await User.findByIdAndUpdate(req.userId, { schedulingMode: mode });
    const changes = pifoService.switchMode(mode);

    const queue = pifoService.getQueue();
    emitQueueUpdate(String(req.userId), queue);
    emitHeadUpdate(String(req.userId), pifoService.peekHead());

    res.json({ success: true, mode, changedCount: changes.length, queue });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
