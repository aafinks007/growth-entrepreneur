import { useRef, useState } from 'react';
import { UploadCloud, FolderOpen, X, FileText, Film, Image as ImageIcon, Loader2 } from 'lucide-react';
import { filesFromDrop } from '../../lib/collectFiles';

const ICONS = { image: ImageIcon, video: Film, document: FileText };

// Drag & drop / tap-to-choose upload area used in the admin panel.
// - kind: 'image' | 'video' | 'document' | 'bulk'
// - value: current uploaded URL (shows a preview with a remove button)
// - allowFolder: shows a "Choose folder" button (desktop browsers)
const UploadDropzone = ({ label, hint, accept, multiple = false, allowFolder = false, kind = 'image', value, onFiles, onClear, busy = false, busyText = 'Uploading…' }) => {
  const fileRef = useRef(null);
  const folderRef = useRef(null);
  const [over, setOver] = useState(false);
  const Icon = ICONS[kind] || UploadCloud;
  const canPickFolder = allowFolder && typeof document !== 'undefined' && 'webkitdirectory' in document.createElement('input');

  const send = (list) => {
    const files = [...list];
    if (files.length && !busy) onFiles(multiple ? files : files.slice(0, 1));
  };

  const onDrop = async (e) => {
    e.preventDefault();
    setOver(false);
    if (busy) return;
    send(await filesFromDrop(e.dataTransfer));
  };

  const onPick = (e) => {
    send(e.target.files || []);
    e.target.value = '';
  };

  if (value && !busy) {
    return (
      <div className="upload-zone has-file">
        {label && <span className="upload-label">{label}</span>}
        <div className="upload-preview">
          {kind === 'image' && <img src={value} alt="" />}
          {kind === 'video' && <video src={value} muted playsInline preload="metadata" />}
          {kind === 'document' && <div className="upload-doc"><FileText size={28} /><span>Document ready</span></div>}
          {onClear && (
            <button type="button" className="upload-remove" onClick={onClear} aria-label="Remove file">
              <X size={16} />
            </button>
          )}
        </div>
        <button type="button" className="upload-replace" onClick={() => fileRef.current?.click()}>Replace</button>
        <input ref={fileRef} type="file" accept={accept} onChange={onPick} hidden />
      </div>
    );
  }

  return (
    <div className="upload-zone">
      {label && <span className="upload-label">{label}</span>}
      <div
        role="button"
        tabIndex={0}
        className={`upload-drop${over ? ' is-over' : ''}${busy ? ' is-busy' : ''}`}
        onClick={() => !busy && fileRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !busy && fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); if (!busy) setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        {busy ? <Loader2 size={30} className="upload-spin" /> : <Icon size={30} />}
        <strong>{busy ? busyText : over ? 'Drop to upload' : 'Tap to choose or drag here'}</strong>
        {hint && !busy && <small>{hint}</small>}
      </div>
      {canPickFolder && !busy && (
        <button type="button" className="upload-folder" onClick={() => folderRef.current?.click()}>
          <FolderOpen size={16} /> Choose a whole folder
        </button>
      )}
      <input ref={fileRef} type="file" accept={accept} multiple={multiple} onChange={onPick} hidden />
      {canPickFolder && <input ref={folderRef} type="file" webkitdirectory="" directory="" multiple onChange={onPick} hidden />}
    </div>
  );
};

export default UploadDropzone;
