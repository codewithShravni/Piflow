import { AnimatePresence } from 'framer-motion';
import TaskCard from './TaskCard';
import useQueueStore from '../store/useQueueStore';

export default function QueueView() {
  const queue = useQueueStore((s) => s.queue);

  if (queue.length === 0) {
    return (
      <div className="queue-empty">
        <span className="queue-empty__icon">📭</span>
        <p>Queue is empty. Push a task to get started.</p>
      </div>
    );
  }

  return (
    <div className="queue-view">
      <div className="queue-header">
        <h2>Live Queue</h2>
        <span className="queue-count">{queue.length} tasks</span>
      </div>
      <div className="queue-list">
        <AnimatePresence initial={false}>
          {queue.map((task, index) => (
            <TaskCard
              key={String(task._id)}
              task={task}
              rank={index + 1}
              isHead={index === 0}
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
