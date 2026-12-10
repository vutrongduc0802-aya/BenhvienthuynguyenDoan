/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import {
  ImagePlus,
  Link2,
  Trash2,
  ZoomIn,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Images,
  CornerDownLeft,
} from 'lucide-react';
import { NewsArticleImage } from '../types';
import {
  compressImageFiles,
  estimateDataUrlBytes,
  formatBytesCompact,
} from '../utils/imageUpload';

interface ArticleImagesFieldProps {
  images: NewsArticleImage[];
  onChange: (nextImages: NewsArticleImage[]) => void;
  onInsertMarker?: (indexOneBased: number) => void;
  maxImages?: number;
  onNotify?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export default function ArticleImagesField({
  images,
  onChange,
  onInsertMarker,
  maxImages = 5,
  onNotify,
}: ArticleImagesFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlDraft, setUrlDraft] = useState('');
  const [captionDraft, setCaptionDraft] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const reportError = (msg: string) => {
    setErrorMsg(msg);
    onNotify?.(msg, 'error');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const selectedFiles: File[] = Array.from(files) as File[];
    e.target.value = '';

    setErrorMsg('');
    const remainingSlots = maxImages - images.length;
    if (remainingSlots <= 0) {
      reportError(`Mỗi bài viết hỗ trợ tối đa ${maxImages} ảnh tích hợp trong nội dung.`);
      return;
    }

    const filesToProcess = selectedFiles.slice(0, remainingSlots);
    setIsProcessing(true);
    try {
      const { images: compressed, errors } = await compressImageFiles(filesToProcess, {
        maxDimension: 1000,
        quality: 0.76,
        maxBytes: 95 * 1024,
      });

      if (compressed.length > 0) {
        const added: NewsArticleImage[] = compressed.map((url) => ({
          url,
          caption: '',
        }));
        onChange([...images, ...added]);
        onNotify?.(`Đã tải ${compressed.length} ảnh minh họa từ thiết bị.`, 'success');
      }
      if (errors.length > 0) {
        reportError(errors[0]);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddUrl = () => {
    setErrorMsg('');
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (images.length >= maxImages) {
      reportError(`Mỗi bài viết hỗ trợ tối đa ${maxImages} ảnh tích hợp.`);
      return;
    }
    if (!/^https?:\/\/|^data:image\//i.test(trimmed)) {
      reportError('URL ảnh cần bắt đầu bằng https:// hoặc http://.');
      return;
    }
    onChange([...images, { url: trimmed, caption: captionDraft.trim() }]);
    setUrlDraft('');
    setCaptionDraft('');
  };

  const handleCaptionChange = (idx: number, caption: string) => {
    onChange(images.map((item, i) => (i === idx ? { ...item, caption } : item)));
  };

  const handleRemoveImage = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
    if (lightboxIdx !== null && lightboxIdx >= images.length - 1) {
      setLightboxIdx(null);
    }
  };

  return (
    <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 space-y-3 text-left text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-teal-100 text-teal-700 shrink-0">
            <Images size={14} />
          </span>
          <div>
            <h4 className="font-extrabold text-slate-800">
              Ảnh tích hợp trong bài viết ({images.length}/{maxImages})
            </h4>
            <p className="text-[11px] text-slate-500">
              Chèn thẻ <code className="font-mono text-teal-700">[IMG:1]</code> vào nội dung hoặc tự động xen kẽ giữa các đoạn văn.
            </p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={isProcessing || images.length >= maxImages}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-[11px] cursor-pointer transition-colors shadow-sm"
        >
          {isProcessing ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <ImagePlus size={13} />
          )}
          <span>{isProcessing ? 'Đang xử lý...' : 'Tải ảnh từ thiết bị'}</span>
        </button>
      </div>

      {/* Add via URL */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-6 relative">
          <Link2
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Hoặc dán URL ảnh (https://...)"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl bg-white text-[11px] font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div className="sm:col-span-4">
          <input
            type="text"
            placeholder="Chú thích ảnh (tùy chọn)"
            value={captionDraft}
            onChange={(e) => setCaptionDraft(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-[11px] focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          disabled={!urlDraft.trim() || images.length >= maxImages}
          className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-50 font-bold text-slate-700 text-[11px] cursor-pointer"
        >
          + Thêm URL
        </button>
      </div>

      {errorMsg && (
        <p className="text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {errorMsg}
        </p>
      )}

      {images.length === 0 ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border border-dashed border-slate-300 rounded-xl py-4 px-3 text-center bg-white/70 hover:bg-teal-50/40 hover:border-teal-400 cursor-pointer transition-colors"
        >
          <p className="text-[11px] text-slate-500 font-medium">
            Chưa có ảnh tích hợp trong nội dung. Nhấn để chọn ảnh từ điện thoại hoặc máy tính.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {images.map((item, idx) => {
            const isData = item.url.startsWith('data:image/');
            const markerIndex = idx + 1;
            return (
              <div
                key={idx}
                className="flex flex-col sm:flex-row gap-3 p-2.5 bg-white border border-slate-200 rounded-xl items-start sm:items-center"
              >
                <div className="relative w-24 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                  <img
                    src={item.url}
                    alt={item.caption || `Ảnh bài viết ${markerIndex}`}
                    referrerPolicy="no-referrer"
                    onClick={() => setLightboxIdx(idx)}
                    className="w-full h-full object-cover cursor-pointer"
                  />
                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/80 text-white font-mono text-[10px] font-bold">
                    [IMG:{markerIndex}]
                  </span>
                </div>

                <div className="flex-1 min-w-0 w-full space-y-1.5">
                  <input
                    type="text"
                    placeholder={`Chú thích cho ảnh #${markerIndex}...`}
                    value={item.caption || ''}
                    onChange={(e) => handleCaptionChange(idx, e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                    {isData ? (
                      <span>Từ thiết bị ({formatBytesCompact(estimateDataUrlBytes(item.url))})</span>
                    ) : (
                      <span className="truncate max-w-[200px] font-mono">{item.url}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  {onInsertMarker && (
                    <button
                      type="button"
                      onClick={() => onInsertMarker(markerIndex)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 font-bold text-[11px] cursor-pointer"
                      title={`Chèn [IMG:${markerIndex}] vào vị trí con trỏ trong nội dung`}
                    >
                      <CornerDownLeft size={11} />
                      <span>Chèn vào bài</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                    title="Phóng to ảnh"
                  >
                    <ZoomIn size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                    title="Xóa ảnh"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {lightboxIdx !== null && images[lightboxIdx] && (
        <div
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-[1050] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full flex flex-col items-center gap-3"
          >
            <div className="w-full flex items-center justify-between text-white text-xs px-1">
              <span className="font-bold">
                Ảnh minh họa #{lightboxIdx + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="relative w-full flex items-center justify-center">
              {images.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx - 1 + images.length) % images.length)
                  }
                  className="absolute left-2 p-2.5 rounded-full bg-white/20 hover:bg-white/35 text-white cursor-pointer"
                >
                  <ChevronLeft size={20} />
                </button>
              )}
              <img
                src={images[lightboxIdx].url}
                alt={images[lightboxIdx].caption || `Ảnh ${lightboxIdx + 1}`}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[75vh] object-contain rounded-xl bg-white shadow-2xl"
              />
              {images.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % images.length)}
                  className="absolute right-2 p-2.5 rounded-full bg-white/20 hover:bg-white/35 text-white cursor-pointer"
                >
                  <ChevronRight size={20} />
                </button>
              )}
            </div>
            {images[lightboxIdx].caption && (
              <p className="text-xs text-slate-200 text-center max-w-xl">
                {images[lightboxIdx].caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
