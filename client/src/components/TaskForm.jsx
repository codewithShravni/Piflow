import { useState } from 'react';
import { createTask } from '../services/api';
import useQueueStore from '../store/useQueueStore';
import toast from 'react-hot-toast';

export default function TaskForm({ onClose }) {
  const mode = useQueueStore((s) => s.mode);
  const optimisticAdd = useQueueStore((s) => s.optimisticAdd);

  const [form, setForm] = useState({
    title: '',
    description: '',
    deadline: '',
    importance: 5,
    estimatedTime: 1,
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleImportanceChange = (e) => {
    setForm((prev) => ({ ...prev, importance: Number(e.target.value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await createTask({
        ...form,
        importance: Number(form.importance),
        estimatedTime: Number(form.estimatedTime),
      });
      optimisticAdd(data.task);
      toast.success('Task pushed into queue!');
      onClose?.();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="task-form">
      <h2 className="form-title">New Task</h2>

      <div className="form-group">
        <label>Title</label>
        <input
          name="title"
          value={form.title}
          onChange={handleChange}
          required
          placeholder="e.g. Submit DSA assignment"
        />
      </div>

      <div className="form-group">
        <label>Description</label>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          rows={3}
          placeholder="Optional details..."
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Deadline</label>
          <input
            type="datetime-local"
            name="deadline"
            value={form.deadline}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Estimated Time (hrs)</label>
          <input
            type="number"
            name="estimatedTime"
            value={form.estimatedTime}
            onChange={handleChange}
            min="0.25"
            step="0.25"
            required
          />
        </div>
      </div>

      <div className="form-group">
        <label>
          Importance: <span className="importance-value">{form.importance}</span>
        </label>
        <input
          type="range"
          name="importance"
          value={form.importance}
          onChange={handleImportanceChange}
          min="1"
          max="10"
          step="1"
          className="slider"
        />
        <div className="slider-labels">
          <span>Low (1)</span>
          <span>High (10)</span>
        </div>
      </div>

      <div className="form-mode-badge">
        Scheduling: <strong>{mode}</strong>
      </div>

      <div className="form-actions">
        <button type="button" onClick={onClose} className="btn-secondary">
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Pushing...' : 'Push Into Queue →'}
        </button>
      </div>
    </form>
  );
}
