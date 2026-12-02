// Serve Supabase Storage images through Vercel's image optimizer:
// resized to the size actually shown, converted to WebP, cached at the edge.
// The original files in Storage are never changed.

export const IMAGE_SIZES = [96, 256, 640, 960, 1280, 1920]; // must match vercel.json "images.sizes"

const canOptimize = (url) =>
  typeof url === 'string' &&
  /\.supabase\.co\/storage\/v1\/object\/public\//.test(url) &&
  !/\.(gif|svg|mp4|webm|mov|pdf|docx?)(\?|$)/i.test(url) &&
  typeof window !== 'undefined' &&
  !/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);

export const optimized = (url, width = 960, quality = 70) => {
  if (!canOptimize(url)) return url;
  const w = IMAGE_SIZES.find((s) => s >= width) || IMAGE_SIZES[IMAGE_SIZES.length - 1];
  return `/_vercel/image?url=${encodeURIComponent(url)}&w=${w}&q=${quality}`;
};

// srcSet for responsive <img>, e.g. srcSetFor(url, [256, 640, 960])
export const srcSetFor = (url, widths = [640, 960, 1280]) =>
  canOptimize(url) ? widths.map((w) => `${optimized(url, w)} ${w}w`).join(', ') : undefined;

// Width to request for an element, based on its on-screen size and the screen's pixel density
export const widthFor = (el, fallback = 960) => {
  const cssWidth = el?.clientWidth || fallback / 2;
  return Math.min(1920, Math.ceil(cssWidth * Math.min(window.devicePixelRatio || 1, 2.5)));
};
