// Turns whatever the admin picks or drops (files, folders, ZIP files) into a flat list of media files.

const MIME = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
  bmp: 'image/bmp', svg: 'image/svg+xml', heic: 'image/heic', heif: 'image/heif', avif: 'image/avif',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', m4v: 'video/mp4', avi: 'video/x-msvideo', mkv: 'video/x-matroska',
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export const extOf = (name = '') => (name.split('.').pop() || '').toLowerCase();
export const mimeOf = (name) => MIME[extOf(name)] || '';
export const kindOf = (file) => {
  const t = file.type || mimeOf(file.name);
  if (t.startsWith('image/')) return 'image';
  if (t.startsWith('video/')) return 'video';
  if (/pdf|word|msword/.test(t)) return 'document';
  if (extOf(file.name) === 'zip') return 'zip';
  return 'other';
};

const isJunk = (path) => /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|desktop\.ini)|(^|\/)\._/i.test(path);

const withType = (file) => (file.type ? file : new File([file], file.name, { type: mimeOf(file.name), lastModified: file.lastModified }));

// Read every file inside dropped folders (Chrome, Edge, Safari, Firefox)
async function readEntry(entry, path = '') {
  if (entry.isFile) {
    const file = await new Promise((res, rej) => entry.file(res, rej));
    return isJunk(path + file.name) ? [] : [withType(file)];
  }
  if (entry.isDirectory) {
    const reader = entry.createReader();
    const all = [];
    for (;;) {
      const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
      if (!batch.length) break;
      all.push(...batch);
    }
    const nested = await Promise.all(all.map((e) => readEntry(e, `${path}${entry.name}/`)));
    return nested.flat();
  }
  return [];
}

export async function filesFromDrop(dataTransfer) {
  const items = [...(dataTransfer.items || [])];
  const entries = items.map((it) => it.webkitGetAsEntry?.()).filter(Boolean);
  if (entries.length) return (await Promise.all(entries.map((e) => readEntry(e)))).flat();
  return [...(dataTransfer.files || [])].map(withType);
}

// Unpack ZIP files (images, videos and documents inside are kept, sorted by name)
export async function expandZips(files, onStatus) {
  const out = [];
  for (const file of files) {
    if (kindOf(file) !== 'zip') { out.push(withType(file)); continue; }
    onStatus?.(`Opening ${file.name}…`);
    const { unzip } = await import('fflate');
    const buf = new Uint8Array(await file.arrayBuffer());
    const entries = await new Promise((res, rej) => unzip(buf, (err, data) => (err ? rej(err) : res(data))));
    Object.keys(entries)
      .filter((p) => !p.endsWith('/') && !isJunk(p))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .forEach((p) => {
        const name = p.split('/').pop();
        const type = mimeOf(name);
        if (type) out.push(new File([entries[p]], name, { type }));
      });
  }
  return out;
}

// Nice project title from a file name: "summer_offer-reel_01.mp4" -> "Summer Offer Reel 01"
export const titleFromName = (name) =>
  name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Untitled';
