// Compresses images and videos in the browser before they are uploaded.
// Images -> WebP (max 1920px), videos -> H.264 MP4 (max 1280px) via ffmpeg.wasm.
// If anything fails, the original file is uploaded unchanged.

const MAX_IMAGE_SIDE = 1920;
const IMAGE_QUALITY = 0.82;
const MAX_VIDEO_SIDE = 1280;
const VIDEO_SKIP_BELOW_BYTES = 4 * 1024 * 1024; // small videos are uploaded as-is
const CORE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';

const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1) + ' MB';

// ---------- small progress overlay (works on any admin screen) ----------
let overlay;
const showStatus = (text, onSkip) => {
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:100000;background:#111;color:#fff;border:1px solid #3b82f6;border-radius:12px;padding:12px 16px;font:500 14px Outfit,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5);display:flex;gap:12px;align-items:center;max-width:92vw';
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = '';
  const span = document.createElement('span');
  span.textContent = text;
  overlay.appendChild(span);
  if (onSkip) {
    const b = document.createElement('button');
    b.textContent = 'Skip';
    b.style.cssText = 'background:#333;color:#fff;border:0;border-radius:8px;padding:6px 10px;cursor:pointer';
    b.onclick = onSkip;
    overlay.appendChild(b);
  }
};
const hideStatus = (delay = 0) => {
  setTimeout(() => { overlay?.remove(); overlay = null; }, delay);
};

// ---------- images ----------
export async function compressImage(file) {
  if (!/^image\/(jpeg|png|webp|bmp|heic|heif)$/i.test(file.type)) return file; // skip gif/svg/etc.
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', IMAGE_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name, { type: 'image/webp', lastModified: Date.now() });
  } catch (err) {
    console.warn('Image compression skipped:', err);
    return file;
  }
}

// ---------- videos ----------
let ffmpegPromise;
const loadFFmpeg = () => {
  if (!ffmpegPromise) {
    ffmpegPromise = (async () => {
      const [{ FFmpeg }, { toBlobURL }] = await Promise.all([import('@ffmpeg/ffmpeg'), import('@ffmpeg/util')]);
      const ffmpeg = new FFmpeg();
      await ffmpeg.load({
        coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      return ffmpeg;
    })().catch((e) => { ffmpegPromise = null; throw e; });
  }
  return ffmpegPromise;
};

export async function compressVideo(file) {
  if (!file.type.startsWith('video/')) return file;
  // small MP4/WebM files are fine as they are; other formats (MOV, AVI...) are always converted to MP4
  if (file.size < VIDEO_SKIP_BELOW_BYTES && /video\/(mp4|webm)/.test(file.type)) return file;
  let skipped = false;
  let ffmpeg;
  const skip = () => { skipped = true; try { ffmpeg?.terminate(); } catch { /* ignore */ } };
  try {
    showStatus('Preparing video compressor…', skip);
    ffmpeg = await loadFFmpeg();
    if (skipped) return file;
    const onProgress = ({ progress }) => {
      const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
      showStatus(`Compressing video ${pct}% (${mb(file.size)})`, skip);
    };
    ffmpeg.on('progress', onProgress);
    const { fetchFile } = await import('@ffmpeg/util');
    const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
    const input = `input.${ext}`;
    await ffmpeg.writeFile(input, await fetchFile(file));
    const code = await ffmpeg.exec([
      '-i', input,
      '-vf', `scale=w='if(gt(iw,ih),min(${MAX_VIDEO_SIDE},iw),-2)':h='if(gt(iw,ih),-2,min(${MAX_VIDEO_SIDE},ih))'`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart',
      'output.mp4',
    ]);
    ffmpeg.off('progress', onProgress);
    if (code !== 0 || skipped) throw new Error('ffmpeg exit ' + code);
    const data = await ffmpeg.readFile('output.mp4');
    await ffmpeg.deleteFile(input).catch(() => {});
    await ffmpeg.deleteFile('output.mp4').catch(() => {});
    if (!data?.length || data.length >= file.size) { hideStatus(); return file; }
    showStatus(`Video compressed: ${mb(file.size)} → ${mb(data.length)}. Uploading…`);
    hideStatus(2500);
    return new File([data.buffer], file.name, { type: 'video/mp4', lastModified: Date.now() });
  } catch (err) {
    if (skipped) { ffmpegPromise = null; }
    console.warn('Video compression skipped:', err);
    showStatus('Uploading original video…');
    hideStatus(2500);
    return file;
  }
}

export async function compressForUpload(file) {
  if (!(file instanceof Blob) || !file.type) return file;
  if (file.type.startsWith('image/')) {
    const before = file.size;
    const out = await compressImage(file);
    if (out !== file) console.info(`Image compressed: ${mb(before)} → ${mb(out.size)}`);
    return out;
  }
  if (file.type.startsWith('video/')) return compressVideo(file);
  return file;
}
