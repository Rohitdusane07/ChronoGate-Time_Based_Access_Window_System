import { useEffect, useState } from 'react';

export function useNow(intervalMs = 1000, serverOffset = 0) {
  const [now, setNow] = useState(() => Date.now() + serverOffset);
  useEffect(() => {
    setNow(Date.now() + serverOffset);
    const t = setInterval(() => setNow(Date.now() + serverOffset), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs, serverOffset]);
  return now;
}
