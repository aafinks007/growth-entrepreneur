import { optimized, srcSetFor } from '../lib/img';

// <img> that loads a right-sized WebP of a Supabase image, falling back to the original on error.
// `widths` = candidate widths for srcSet, `sizes` = how wide it is shown (CSS sizes syntax).
const OptImg = ({ src, widths, sizes, width = 960, loading = 'lazy', decoding = 'async', onError, ...props }) => {
  const handleError = (e) => {
    const img = e.currentTarget;
    if (img.dataset.fallback !== '1' && src) {
      img.dataset.fallback = '1';
      img.removeAttribute('srcset');
      img.src = src;
    }
    onError?.(e);
  };
  return (
    <img
      src={optimized(src, width)}
      srcSet={widths ? srcSetFor(src, widths) : undefined}
      sizes={widths ? sizes : undefined}
      loading={loading}
      decoding={decoding}
      onError={handleError}
      {...props}
    />
  );
};

export default OptImg;
