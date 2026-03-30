import { completeTask, deleteTask } from '../services/api';
import useQueueStore from '../store/useQueueStore';
import { useCountdown } from '../hooks/useCountdown';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

export default function TaskCard({ task, rank, isHead = false }) {
  const optimisticRemove = useQueueStore((s) => s.optimisticRemove);
  const countdown = useCountdown(task.deadline);
  const isOverdue = countdown === 'OVERDUE';

  const handleComplete = async () => {
    try {
      optimisticRemove(task._id);
      await completeTask(task._id);
      toast.success('Task completed! ✓');
    } catch {
      toast.error('Failed to complete task');
    }
  };

  const handleDelete = async () => {
    try {
      optimisticRemove(task._id);
      await deleteTask(task._id);
      toast('Task removed from queue', { icon: '🗑️' });
    } catch {
      toast.error('Failed to delete task');
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className={`task-card ${isHead ? 'task-card--head' : ''} ${isOverdue ? 'task-card--overdue' : ''}`}
    >
      <div className="task-card__rank">
        <span className="rank-label">#{rank}</span>
        <span className="rank-value">{task.rank?.toFixed(2)}</span>
      </div>

      <div className="task-card__body">
        <h3 className="task-card__title">{task.title}</h3>
        {task.description && (
          <p className="task-card__desc">{task.description}</p>
        )}

        <div className="task-card__meta">
          <span className={`meta-chip ${isOverdue ? 'chip--danger' : 'chip--info'}`}>
            ⏱ {countdown}
          </span>
          <span className="meta-chip chip--purple">
            ★ {task.importance}/10
          </span>
          <span className="meta-chip chip--gray">
            ~{task.estimatedTime}h
          </span>
        </div>
      </div>

      <div className="task-card__actions">
        <button onClick={handleComplete} className="btn-complete" title="Mark complete">
          ✓
        </button>
        <button onClick={handleDelete} className="btn-delete" title="Delete task">
          ✕
        </button>
      </div>
    </motion.div>
  );
}
