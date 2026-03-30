import { updateSchedulingMode } from '../services/api';
import useQueueStore from '../store/useQueueStore';
import toast from 'react-hot-toast';

const MODES = [
  {
    id: 'LSTF',
    label: 'LSTF',
    desc: 'Least Slack Time First — deadline-sensitive',
    icon: '⏰',
  },
  {
    id: 'STRICT',
    label: 'Strict Priority',
    desc: 'Pure importance ordering',
    icon: '🔥',
  },
  {
    id: 'FAIR',
    label: 'Fair',
    desc: 'Balanced across all factors',
    icon: '⚖️',
  },
];

export default function SchedulingModeSelector() {
  const mode = useQueueStore((s) => s.mode);
  const setMode = useQueueStore((s) => s.setMode);

  const handleChange = async (newMode) => {
    if (newMode === mode) return;
    try {
      setMode(newMode);
      await updateSchedulingMode(newMode);
      toast.success(`Switched to ${newMode} mode — queue re-ranked!`);
    } catch {
      toast.error('Failed to switch mode');
    }
  };

  return (
    <div className="mode-selector">
      <div className="mode-selector__label">Scheduling Policy</div>
      <div className="mode-selector__options">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => handleChange(m.id)}
            className={`mode-btn ${mode === m.id ? 'mode-btn--active' : ''}`}
            title={m.desc}
          >
            <span className="mode-icon">{m.icon}</span>
            <span className="mode-name">{m.label}</span>
          </button>
        ))}
      </div>
      <p className="mode-desc">
        {MODES.find((m) => m.id === mode)?.desc}
      </p>
    </div>
  );
}
