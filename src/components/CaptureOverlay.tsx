import { useState, useRef } from 'react';
import { Crop, ScanText, Check } from 'lucide-react';
import ReactCrop, { type Crop as ReactCropType } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

interface CaptureOverlayProps {
  frame: string;
  capMode: 'attach' | 'ocr';
  onConfirm: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

export default function CaptureOverlay({ frame, capMode, onConfirm, onCancel }: CaptureOverlayProps) {
  const [crop, setCrop] = useState<ReactCropType>();
  const [doneCrop, setDoneCrop] = useState<ReactCropType | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const handleConfirm = () => {
    if (!doneCrop || !imgRef.current) return;
    const image = imgRef.current;
    const sx = image.naturalWidth / image.width;
    const sy = image.naturalHeight / image.height;
    const x = doneCrop.x * sx;
    const y = doneCrop.y * sy;
    const w = doneCrop.width * sx;
    const h = doneCrop.height * sy;

    if (w <= 0 || h <= 0) {
      onCancel();
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')?.drawImage(image, x, y, w, h, 0, 0, w, h);
    onConfirm(canvas.toDataURL('image/png'));
  };

  return (
    <div className="capture-overlay">
      <div className="capture-toolbar">
        <Crop size={15} className="text-cyan-400" />
        <span>{capMode === 'ocr' ? 'Select text area' : 'Select region'}</span>
        <div className="w-px h-5 bg-white/10" />
        <button
          onClick={onCancel}
          className="text-white/40 hover:text-white transition-colors"
        >
          Cancel
        </button>
      </div>

      <div className="max-w-full max-h-[85vh] overflow-hidden">
        <ReactCrop crop={crop} onChange={c => setCrop(c)} onComplete={c => setDoneCrop(c)}>
          <img
            ref={imgRef}
            src={frame}
            alt=""
            className="max-w-full max-h-[85vh] object-contain"
            draggable={false}
          />
        </ReactCrop>
      </div>

      {doneCrop && doneCrop.width > 0 && doneCrop.height > 0 && (
        <div className="capture-actions">
          <button onClick={onCancel} className="capture-btn-cancel">
            Cancel
          </button>
          <button onClick={handleConfirm} className="capture-btn-confirm">
            {capMode === 'ocr'
              ? <><ScanText size={15} /> Extract</>
              : <><Check size={15} /> Capture</>
            }
          </button>
        </div>
      )}
    </div>
  );
}
