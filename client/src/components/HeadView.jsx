import { motion, AnimatePresence } from 'framer-motion';
import useQueueStore from '../store/useQueueStore';
import { useCountdown } from '../hooks/useCountdown';
import { completeTask } from '../services/api';
import toast from 'react-hot-toast';

export default function HeadView() {
  const head = useQueueStore((s) => s.head);
  const optimisticRemove = useQueueStore((s) => s.optimisticRemove);

  const handleComplete = async () => {
    if (!head) return;
    try {
      optimisticRemove(head._id);
      await completeTask(head._id);
      toast.success('Head task completed! 🎉');
    } catch (err) {
      console.error('Complete error:', err);
      toast.error(err.response?.data?.error || 'Failed to complete task');
    }
  };

  return (
    <div className="head-view">
      <div className="head-view__label">
        <span className="pulse-dot" />
        HEAD OF QUEUE
      </div>

      <AnimatePresence mode="wait">
        {head ? (
          <motion.div
            key={String(head._id)}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="head-card"
          >
            <HeadCardContent task={head} onComplete={handleComplete} />
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="head-empty"
          >
            No tasks in queue
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function HeadCardContent({ task, onComplete }) {
  const countdown = useCountdown(task.deadline);
  const isOverdue = countdown === 'OVERDUE';

  return (
    <>
      <div className="head-card__rank-badge">#1 PRIORITY</div>
      <h1 className="head-card__title">{task.title}</h1>
      {task.description && (
        <p className="head-card__desc">{task.description}</p>
      )}

      <div className="head-card__stats">
        <div className="stat-block">
          <span className="stat-label">Time Left</span>
          <span className={`stat-value ${isOverdue ? 'stat-danger' : ''}`}>{countdown}</span>
        </div>
        <div className="stat-block">
          <span className="stat-label">Importance</span>
          <span className="stat-value">{task.importance}/10</span>
        </div>
        <div className="stat-block">
          <span className="stat-label">Est. Time</span>
          <span className="stat-value">{task.estimatedTime}h</span>
        </div>
        <div className="stat-block">
          <span className="stat-label">PIFO Rank</span>
          <span className="stat-value rank">{task.rank?.toFixed(3)}</span>
        </div>
      </div>

      <button className="btn-complete-head" onClick={onComplete}>
        ✓ Mark Complete
      </button>
    </>
  );
}
