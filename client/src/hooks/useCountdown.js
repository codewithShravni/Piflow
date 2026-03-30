import { useState, useEffect } from 'react';

/**
 * Returns a live countdown string (e.g. "2h 34m") until the given deadline.
 * Updates every minute. Returns "OVERDUE" if deadline has passed.
 *
 * @param {Date|string} deadline
 * @returns {string}
 */
export function useCountdown(deadline) {
  const [label, setLabel] = useState('');

  useEffect(() => {
    function compute() {
      const diff = new Date(deadline).getTime() - Date.now();
      if (diff <= 0) return setLabel('OVERDUE');

      const totalMinutes = Math.floor(diff / 60000);
      const days = Math.floor(totalMinutes / 1440);
      const hours = Math.floor((totalMinutes % 1440) / 60);
      const minutes = totalMinutes % 60;

      const parts = [];
      if (days > 0) parts.push(`${days}d`);
      if (hours > 0) parts.push(`${hours}h`);
      parts.push(`${minutes}m`);
      setLabel(parts.join(' '));
    }

    compute();
    const interval = setInterval(compute, 60000);
    return () => clearInterval(interval);
  }, [deadline]);

  return label;
}
