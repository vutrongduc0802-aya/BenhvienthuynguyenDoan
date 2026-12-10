/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const PASSWORD_HINT =
  'Ít nhất 8 ký tự, gồm chữ cái, chữ số và ký hiệu đặc biệt (VD: Abcd@1234)';
export const PHONE_HINT = 'Đúng 10 chữ số (bắt đầu bằng 0)';
export const FOREIGN_PHONE_HINT = 'Chọn đầu số quốc gia và nhập 6–12 chữ số điện thoại';
export const CCCD_HINT = 'Đúng 12 chữ số';
export const PASSPORT_HINT = 'Từ 6–15 ký tự chữ cái/số in hoa (VD: M12345678)';
export const BHYT_HINT = 'Đúng 15 ký tự: 2 chữ cái đầu + 13 chữ số (VD: GD4797912345678)';

export interface CountryDialOption {
  code: string;
  label: string;
}

export const COUNTRY_DIAL_CODES: CountryDialOption[] = [
  { code: '+82', label: '+82 (Hàn Quốc)' },
  { code: '+81', label: '+81 (Nhật Bản)' },
  { code: '+86', label: '+86 (Trung Quốc)' },
  { code: '+886', label: '+886 (Đài Loan)' },
  { code: '+1', label: '+1 (Hoa Kỳ / Canada)' },
  { code: '+44', label: '+44 (Anh)' },
  { code: '+65', label: '+65 (Singapore)' },
  { code: '+66', label: '+66 (Thái Lan)' },
  { code: '+856', label: '+856 (Lào)' },
  { code: '+855', label: '+855 (Campuchia)' },
  { code: '+33', label: '+33 (Pháp)' },
  { code: '+49', label: '+49 (Đức)' },
  { code: '+61', label: '+61 (Úc)' },
  { code: '+91', label: '+91 (Ấn Độ)' },
  { code: '+7', label: '+7 (Nga)' },
];

export function sanitizePhoneInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 10);
}

export function sanitizeForeignLocalPhoneInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 12);
}

export function sanitizeDialCodeInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits ? `+${digits}` : '+';
}

export function sanitizeFlexiblePhoneInput(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('+')) {
    return `+${trimmed.slice(1).replace(/\D/g, '').slice(0, 15)}`;
  }
  return trimmed.replace(/\D/g, '').slice(0, 10);
}

export function sanitizeCccdInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 12);
}

export function sanitizePassportInput(value: string): string {
  return value
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(0, 15);
}

export function sanitizeFlexibleIdentityInput(value: string): string {
  return value
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(0, 15);
}

export function sanitizeBhytInput(value: string): string {
  return value
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(0, 15);
}

export function formatInternationalPhone(dialCode: string, localDigits: string): string {
  const cleanDial = `+${dialCode.replace(/\D/g, '').slice(0, 4)}`;
  const cleanLocal = localDigits.replace(/\D/g, '').slice(0, 12);
  return cleanLocal ? `${cleanDial}${cleanLocal}` : '';
}

export function parseInternationalPhone(rawPhone: string): {
  isForeign: boolean;
  dialCode: string;
  localNumber: string;
} {
  const trimmed = (rawPhone || '').trim();
  if (!trimmed.startsWith('+')) {
    return {
      isForeign: false,
      dialCode: '+82',
      localNumber: sanitizePhoneInput(trimmed),
    };
  }
  const sorted = [...COUNTRY_DIAL_CODES].sort((a, b) => b.code.length - a.code.length);
  const matched = sorted.find((c) => trimmed.startsWith(c.code));
  if (matched) {
    return {
      isForeign: true,
      dialCode: matched.code,
      localNumber: sanitizeForeignLocalPhoneInput(trimmed.slice(matched.code.length)),
    };
  }
  const customMatch = trimmed.match(/^(\+\d{1,4})(\d*)$/);
  if (customMatch) {
    return {
      isForeign: true,
      dialCode: customMatch[1],
      localNumber: sanitizeForeignLocalPhoneInput(customMatch[2]),
    };
  }
  return {
    isForeign: true,
    dialCode: '+82',
    localNumber: sanitizeForeignLocalPhoneInput(trimmed),
  };
}

export function validatePassword(password: string): string | null {
  if (!password || password.length < 8) {
    return 'Mật khẩu phải có ít nhất 8 ký tự, bao gồm chữ cái, chữ số và ký hiệu đặc biệt!';
  }
  if (/\s/.test(password)) {
    return 'Mật khẩu không được chứa khoảng trắng!';
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9\s]/.test(password)) {
    return 'Mật khẩu phải có ít nhất 8 ký tự, gồm cả chữ cái, chữ số và ký hiệu đặc biệt (VD: @, #, $, !...)!';
  }
  return null;
}

export function validatePhone(phone: string, isForeign = false): string | null {
  const trimmed = phone.trim();
  if (!isForeign) {
    if (!/^0\d{9}$/.test(trimmed)) {
      return 'Số điện thoại Việt Nam phải gồm đúng 10 chữ số (bắt đầu bằng số 0, VD: 0912345678)!';
    }
    return null;
  }
  if (!/^\+[1-9]\d{6,14}$/.test(trimmed)) {
    return 'Số điện thoại quốc tế cần có đầu số quốc gia (+...) và 6–12 chữ số (VD: +821012345678)!';
  }
  return null;
}

export function validatePhoneFlexible(phone: string): string | null {
  const trimmed = phone.trim();
  if (trimmed.startsWith('+')) {
    return validatePhone(trimmed, true);
  }
  return validatePhone(trimmed, false);
}

export function validateCccd(cccd: string, required = false, isForeign = false): string | null {
  const trimmed = cccd.trim().toUpperCase();
  if (!trimmed) {
    if (!required) return null;
    return isForeign
      ? 'Vui lòng nhập số Hộ chiếu (6–15 ký tự chữ/số)!'
      : 'Vui lòng nhập số CCCD (đúng 12 chữ số)!';
  }
  if (isForeign) {
    if (!/^[A-Z0-9]{6,15}$/.test(trimmed)) {
      return 'Số Hộ chiếu phải gồm 6–15 ký tự chữ cái và chữ số in hoa (VD: M12345678)!';
    }
    return null;
  }
  if (!/^\d{12}$/.test(trimmed)) {
    return 'Số CCCD phải gồm đúng 12 chữ số (VD: 031095012345)!';
  }
  return null;
}

export function validateIdentityFlexible(value: string, required = false): string | null {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) {
    return required ? 'Vui lòng nhập số CCCD hoặc số Hộ chiếu!' : null;
  }
  if (/^\d+$/.test(trimmed)) {
    return /^\d{12}$/.test(trimmed)
      ? null
      : 'Số CCCD phải gồm đúng 12 chữ số (hoặc nhập số Hộ chiếu gồm chữ & số 6–15 ký tự)!';
  }
  if (!/^[A-Z0-9]{6,15}$/.test(trimmed)) {
    return 'Số Hộ chiếu phải gồm 6–15 ký tự chữ cái và chữ số in hoa (VD: M12345678)!';
  }
  return null;
}

export function validateBhyt(code: string, required = false): string | null {
  const trimmed = code.trim().toUpperCase();
  if (!trimmed) {
    return required ? 'Vui lòng nhập số thẻ BHYT (đúng 15 ký tự)!' : null;
  }
  if (!/^[A-Z]{2}\d{13}$/.test(trimmed)) {
    return 'Số thẻ BHYT phải gồm đúng 15 ký tự (2 chữ cái đầu + 13 chữ số, VD: GD4797912345678)!';
  }
  return null;
}
