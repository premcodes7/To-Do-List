import { useEffect, useState } from 'react';
import { toKey } from '../lib/date';

/**
 * Live clock. Re-checks every 30s and when the tab becomes visible,
 * so the "today" key rolls over automatically after midnight.
 */
export function useToday(): { today: string; now: Date } {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = window.setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  return { today: toKey(now), now };
}
