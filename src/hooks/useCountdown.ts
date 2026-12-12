import { useEffect, useState } from 'react';

export function useCountdown(
  endsAt: number | null,
  durationMs: number | null,
  clockOffsetMs: number,
  active: boolean,
) {
  const [remainingMs, setRemainingMs] = useState<number>(durationMs ?? 0);

  useEffect(() => {
    if (!active || !endsAt || !durationMs) {
      setRemainingMs(0);
      return;
    }

    const update = () => {
      const serverNow = Date.now() + clockOffsetMs;
      const left = Math.max(0, endsAt - serverNow);
      setRemainingMs(left);
    };

    update();
    const timer = window.setInterval(update, 100);
    return () => window.clearInterval(timer);
  }, [endsAt, durationMs, clockOffsetMs, active]);

  const progress =
    durationMs && durationMs > 0
      ? Math.max(0, Math.min(1, remainingMs / durationMs))
      : 0;
  const secondsLeft = Math.ceil(remainingMs / 1000);

  return { remainingMs, secondsLeft, progress };
}
