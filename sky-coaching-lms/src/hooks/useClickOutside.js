import { useEffect, useRef } from 'react';

/** Calls `handler` when a click happens outside the returned ref's element. */
export function useClickOutside(handler, active = true) {
  const ref = useRef(null);
  useEffect(() => {
    if (!active) return undefined;
    const listener = (e) => {
      if (ref.current && !ref.current.contains(e.target)) handler(e);
    };
    const onKey = (e) => e.key === 'Escape' && handler(e);
    document.addEventListener('mousedown', listener);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('keydown', onKey);
    };
  }, [handler, active]);
  return ref;
}
