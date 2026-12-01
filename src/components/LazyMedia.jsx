import { useEffect, useRef, useState } from 'react';

// Becomes true once the element is near the viewport (and stays true).
const useNearViewport = (ref, margin = '300px') => {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (!('IntersectionObserver' in window)) { setNear(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); io.disconnect(); }
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, near, margin]);
  return near;
};

// Muted looping preview video: loads only when close to the screen,
// plays while visible, pauses when scrolled away (saves data + battery on phones).
export const LazyVideo = ({ src, ...props }) => {
  const ref = useRef(null);
  const near = useNearViewport(ref);
  useEffect(() => {
    const el = ref.current;
    if (!el || !near || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.play?.().catch(() => {});
      else el.pause?.();
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return (
    <video
      ref={ref}
      src={near ? src : undefined}
      muted
      loop
      playsInline
      preload={near ? 'metadata' : 'none'}
      {...props}
    />
  );
};

// Div with a background image that is only requested when close to the screen.
export const LazyBg = ({ image, style, ...props }) => {
  const ref = useRef(null);
  const near = useNearViewport(ref);
  return (
    <div
      ref={ref}
      style={{ ...style, backgroundImage: near && image ? `url(${image})` : undefined, backgroundColor: 'rgba(255,255,255,0.04)' }}
      {...props}
    />
  );
};
