import { useRef, useState } from 'react';
import { FileText, ImagePlus, Loader2, Trash2, UploadCloud, ExternalLink } from 'lucide-react';
import { compressImage, formatBytes, readFileAsDataURL } from '../../utils/files';
import { cn } from '../../utils/format';

/**
 * Image / PDF upload with preview. Value shape: { name, type, size, dataUrl } or null.
 * mode="photo" shows a round avatar picker and compresses the image.
 */
export default function FileUpload({ value, onChange, accept = 'image/*,application/pdf', mode = 'file', maxSizeMB = 1.5, onError }) {
  const inputRef = useRef(null);
  const [loading, setLoading] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';
    if (mode === 'photo' && !isImage) return onError?.('Please choose an image file (JPG or PNG).');
    if (mode !== 'photo' && !isImage && !isPdf) return onError?.('Only images or PDF files are allowed.');
    if (!isImage && file.size > maxSizeMB * 1024 * 1024) return onError?.(`File is larger than ${maxSizeMB} MB. Please upload a smaller file.`);
    setLoading(true);
    try {
      const dataUrl = isImage ? await compressImage(file, mode === 'photo' ? 320 : 1100) : await readFileAsDataURL(file);
      onChange({ name: file.name, type: isImage ? 'image/jpeg' : file.type, size: Math.round((dataUrl.length * 3) / 4), dataUrl });
    } catch {
      onError?.('Could not read this file.');
    } finally {
      setLoading(false);
    }
  };

  const input = (
    <input ref={inputRef} type="file" accept={mode === 'photo' ? 'image/*' : accept} className="hidden" onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ''; }} />
  );

  if (mode === 'photo') {
    return (
      <div className="flex items-center gap-4">
        {input}
        <button type="button" onClick={() => inputRef.current?.click()} className="group relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 transition hover:border-brand-400 hover:text-brand-600">
          {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : value?.dataUrl ? <img src={value.dataUrl} alt="Student" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6" />}
        </button>
        <div className="text-xs text-slate-500">
          <p className="font-medium text-slate-700">Student photo</p>
          <p className="mt-0.5">JPG or PNG. Resized automatically.</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => inputRef.current?.click()} className="font-medium text-brand-700 hover:underline">
              {value ? 'Change' : 'Upload'}
            </button>
            {value && (
              <button type="button" onClick={() => onChange(null)} className="font-medium text-rose-600 hover:underline">
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {input}
      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          {value.type?.startsWith('image/') ? (
            <img src={value.dataUrl} alt={value.name} className="h-14 w-14 rounded-lg border border-slate-200 object-cover" />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <FileText className="h-6 w-6" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-slate-800">{value.name}</p>
            <p className="text-xs text-slate-500">{formatBytes(value.size)}</p>
            <a href={value.dataUrl} target="_blank" rel="noreferrer" download={value.name} className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
              Open <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <button type="button" onClick={() => onChange(null)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove file">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]); }}
          className={cn('flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/50 px-4 py-5 text-center transition hover:border-brand-400 hover:bg-brand-50/40')}
        >
          {loading ? <Loader2 className="h-5 w-5 animate-spin text-brand-600" /> : <UploadCloud className="h-5 w-5 text-slate-400" />}
          <span className="text-[13px] font-medium text-slate-700">Click or drag a receipt here</span>
          <span className="text-xs text-slate-400">Image or PDF · max {maxSizeMB} MB</span>
        </button>
      )}
    </div>
  );
}
