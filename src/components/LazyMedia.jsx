import { useEffect, useRef, useState } from 'react';
import { optimized, widthFor } from '../lib/img';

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

// Div with a background image that is only requested when close to the screen,
// at the size it is shown (falls back to the original file if the optimized one fails).
export const LazyBg = ({ image, style, ...props }) => {
  const ref = useRef(null);
  const near = useNearViewport(ref);
  const [bg, setBg] = useState(null);
  useEffect(() => {
    if (!near || !image) return;
    const url = optimized(image, widthFor(ref.current));
    if (url === image) { setBg(image); return; }
    const probe = new Image();
    probe.onload = () => setBg(url);
    probe.onerror = () => setBg(image);
    probe.src = url;
  }, [near, image]);
  return (
    <div
      ref={ref}
      style={{ ...style, backgroundImage: bg ? `url(${bg})` : undefined, backgroundColor: 'rgba(255,255,255,0.04)' }}
      {...props}
    />
  );
};
