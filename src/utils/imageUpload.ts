/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ImageCompressOptions {
  maxDimension?: number;
  quality?: number;
  maxBytes?: number;
  preferPng?: boolean;
}

const DEFAULT_OPTIONS: Required<ImageCompressOptions> = {
  maxDimension: 1200,
  quality: 0.78,
  maxBytes: 180 * 1024, // ~180KB per image keeps Firestore documents safely under 1MB
  preferPng: false,
};

export function estimateDataUrlBytes(url: string): number {
  if (!url) return 0;
  if (!url.startsWith('data:')) return url.length;
  const commaIdx = url.indexOf(',');
  if (commaIdx === -1) return url.length;
  const base64 = url.slice(commaIdx + 1);
  return Math.ceil((base64.length * 3) / 4);
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      // Fallback to FileReader for browsers/environments where blob URLs fail
      const reader = new FileReader();
      reader.onload = () => {
        const fallbackImg = new Image();
        fallbackImg.onload = () => resolve(fallbackImg);
        fallbackImg.onerror = () =>
          reject(new Error(`Không thể đọc tệp ảnh "${file.name}". Vui lòng chọn ảnh JPG, PNG hoặc WebP.`));
        fallbackImg.src = String(reader.result || '');
      };
      reader.onerror = () =>
        reject(new Error(`Không thể đọc tệp "${file.name}" từ thiết bị.`));
      reader.readAsDataURL(file);
    };
    img.src = objectUrl;
  });
}

function renderToDataUrl(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  mimeType: 'image/jpeg' | 'image/png',
  quality: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetWidth));
  canvas.height = Math.max(1, Math.round(targetHeight));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ xử lý hình ảnh Canvas.');
  }

  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return mimeType === 'image/png'
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', quality);
}

export async function compressImageFile(
  file: File,
  options?: ImageCompressOptions
): Promise<string> {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  const isLikelyImage =
    file.type.startsWith('image/') ||
    /\.(jpg|jpeg|png|webp|gif|bmp|svg|heic|heif)$/i.test(file.name);

  if (!isLikelyImage) {
    throw new Error(`Tệp "${file.name}" không phải định dạng ảnh hợp lệ.`);
  }

  if (file.size > 25 * 1024 * 1024) {
    throw new Error(`Ảnh "${file.name}" quá lớn (> 25MB). Vui lòng chọn ảnh dung lượng nhỏ hơn.`);
  }

  const img = await loadImageElement(file);
  const naturalWidth = img.naturalWidth || img.width || 800;
  const naturalHeight = img.naturalHeight || img.height || 600;

  let scale = Math.min(1, opts.maxDimension / Math.max(naturalWidth, naturalHeight));
  let width = naturalWidth * scale;
  let height = naturalHeight * scale;

  // Preserve crisp PNG for QR/logos if it stays within maxBytes
  if (opts.preferPng && file.type === 'image/png') {
    const pngDataUrl = renderToDataUrl(img, width, height, 'image/png', 1);
    if (estimateDataUrlBytes(pngDataUrl) <= opts.maxBytes) {
      return pngDataUrl;
    }
  }

  let quality = opts.quality;
  let result = renderToDataUrl(img, width, height, 'image/jpeg', quality);

  // Step down quality if still above target maxBytes
  const qualitySteps = [0.72, 0.62, 0.52];
  for (const q of qualitySteps) {
    if (estimateDataUrlBytes(result) <= opts.maxBytes) break;
    if (q < quality) {
      quality = q;
      result = renderToDataUrl(img, width, height, 'image/jpeg', quality);
    }
  }

  // If still too big (e.g., dense screenshot or huge resolution), shrink dimensions further
  let shrinkAttempts = 0;
  while (estimateDataUrlBytes(result) > opts.maxBytes && shrinkAttempts < 3) {
    shrinkAttempts++;
    width *= 0.72;
    height *= 0.72;
    result = renderToDataUrl(img, width, height, 'image/jpeg', Math.max(0.48, quality));
  }

  if (estimateDataUrlBytes(result) > 320 * 1024) {
    throw new Error(`Ảnh "${file.name}" sau nén vẫn quá lớn để lưu trữ. Vui lòng chọn ảnh nhẹ hơn.`);
  }

  return result;
}

export async function compressImageFiles(
  files: FileList | File[],
  options?: ImageCompressOptions
): Promise<{ images: string[]; errors: string[] }> {
  const list = Array.from(files);
  const images: string[] = [];
  const errors: string[] = [];

  for (const file of list) {
    try {
      const dataUrl = await compressImageFile(file, options);
      images.push(dataUrl);
    } catch (err: any) {
      errors.push(err?.message || `Lỗi xử lý ảnh "${file.name}".`);
    }
  }

  return { images, errors };
}
