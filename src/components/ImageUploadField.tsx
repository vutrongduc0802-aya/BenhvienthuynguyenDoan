/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { Upload, Link2, Trash2, ZoomIn, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import {
  compressImageFile,
  estimateDataUrlBytes,
  formatBytesCompact,
} from '../utils/imageUpload';

interface QuickPreset {
  label: string;
  url: string;
}

interface ImageUploadFieldProps {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
  helperText?: string;
  previewAspect?: 'square' | 'video' | 'avatar';
  maxDimension?: number;
  maxBytes?: number;
  preferPng?: boolean;
  quickPresets?: QuickPreset[];
  required?: boolean;
  compact?: boolean;
}

export default function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = 'https://...',
  helperText,
  previewAspect = 'video',
  maxDimension = 1000,
  maxBytes = 150 * 1024,
  preferPng = false,
  quickPresets,
  required = false,
  compact = false,
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showZoom, setShowZoom] = useState(false);

  const isDataUrl = value.startsWith('data:image/');
  const dataSize = isDataUrl ? formatBytesCompact(estimateDataUrlBytes(value)) : '';

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setIsProcessing(true);
    try {
      const compressed = await compressImageFile(file, {
        maxDimension,
        maxBytes,
        preferPng,
      });
      onChange(compressed);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tải ảnh từ thiết bị.');
    } finally {
      setIsProcessing(false);
    }
  };

  const previewClass =
    previewAspect === 'avatar'
      ? 'w-20 h-20 rounded-xl'
      : previewAspect === 'square'
      ? 'w-32 h-32 rounded-xl'
      : 'w-full aspect-video rounded-xl';

  return (
    <div className="space-y-2 text-xs">
      {label && (
        <label className="font-bold text-slate-700 flex items-center gap-1.5">
          <ImageIcon size={13} className="text-teal-600" />
          <span>
            {label}
            {required ? ' *' : ''}
          </span>
        </label>
      )}

      {/* Preview box */}
      {value ? (
        <div
          className={`relative group border border-slate-200 bg-slate-100 overflow-hidden ${previewClass}`}
        >
          <img
            src={value}
            alt="Xem trước"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowZoom(true)}
              className="p-2 rounded-lg bg-white/95 text-slate-800 hover:bg-white shadow-sm cursor-pointer"
              title="Phóng to ảnh"
            >
              <ZoomIn size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                onChange('');
              }}
              className="p-2 rounded-lg bg-rose-600 text-white hover:bg-rose-700 shadow-sm cursor-pointer"
              title="Xóa ảnh hiện tại"
            >
              <Trash2 size={14} />
            </button>
          </div>
          {isDataUrl && (
            <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-bold">
              Từ thiết bị ({dataSize})
            </span>
          )}
        </div>
      ) : (
        !compact && (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border border-dashed border-slate-300 bg-slate-50/70 hover:bg-teal-50/40 hover:border-teal-400 rounded-xl p-4 text-center cursor-pointer transition-colors"
          >
            <Upload size={18} className="mx-auto text-teal-600 mb-1" />
            <p className="text-[11px] font-bold text-slate-700">
              Nhấn để chọn ảnh từ điện thoại / máy tính
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Hỗ trợ JPG, PNG, WebP (tự động tối ưu dung lượng)
            </p>
          </div>
        )
      )}

      {/* Upload + Clear actions */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelected}
          className="hidden"
        />
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-[11px] cursor-pointer transition-colors shrink-0"
        >
          {isProcessing ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Upload size={13} />
          )}
          <span>{isProcessing ? 'Đang xử lý ảnh...' : 'Tải ảnh từ thiết bị'}</span>
        </button>

        {value && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              onChange('');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] cursor-pointer transition-colors"
          >
            <Trash2 size={12} />
            <span>Xóa ảnh</span>
          </button>
        )}
      </div>

      {/* URL input (shows clean status if data URL is active, or direct input for URLs) */}
      {isDataUrl ? (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-teal-200 bg-teal-50/60 text-[11px] text-teal-900">
          <span className="font-semibold truncate">
            Đã đính kèm ảnh từ thiết bị ({dataSize})
          </span>
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-teal-700 font-bold hover:underline shrink-0 cursor-pointer"
          >
            Đổi sang URL
          </button>
        </div>
      ) : (
        <div className="relative">
          <Link2
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder={placeholder}
            value={value}
            onChange={(e) => {
              setErrorMsg('');
              onChange(e.target.value);
            }}
            className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl bg-white text-[11px] font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      )}

      {quickPresets && quickPresets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] text-slate-400 font-semibold">Mẫu nhanh:</span>
          {quickPresets.map((item, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setErrorMsg('');
                onChange(item.url);
              }}
              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {helperText && <p className="text-[11px] text-slate-400">{helperText}</p>}

      {errorMsg && (
        <p className="text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
          {errorMsg}
        </p>
      )}

      {/* Lightbox */}
      {showZoom && value && (
        <div
          onClick={() => setShowZoom(false)}
          className="fixed inset-0 z-[1050] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl max-h-[88vh] flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setShowZoom(false)}
              className="absolute -top-10 right-0 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              title="Đóng xem ảnh"
            >
              <X size={18} />
            </button>
            <img
              src={value}
              alt="Ảnh phóng to"
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[82vh] object-contain rounded-xl bg-white shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
