/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  UserCog,
  User,
  Phone,
  Mail,
  FileText,
  MapPin,
  KeyRound,
  Eye,
  EyeOff,
  Globe,
  Save,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  BHYT_HINT,
  CCCD_HINT,
  COUNTRY_DIAL_CODES,
  FOREIGN_PHONE_HINT,
  PASSPORT_HINT,
  PASSWORD_HINT,
  PHONE_HINT,
  formatInternationalPhone,
  parseInternationalPhone,
  sanitizeBhytInput,
  sanitizeCccdInput,
  sanitizeDialCodeInput,
  sanitizeForeignLocalPhoneInput,
  sanitizePassportInput,
  sanitizePhoneInput,
  validateBhyt,
  validateCccd,
  validatePassword,
  validatePhone,
} from '../utils/validation';

interface PersonalProfilePanelProps {
  title?: string;
  subtitle?: string;
}

export default function PersonalProfilePanel({
  title = 'Quản Lý Thông Tin Cá Nhân',
  subtitle = 'Cập nhật họ tên, số điện thoại, ngày sinh, giới tính, CCCD/Hộ chiếu, địa chỉ và đổi mật khẩu đăng nhập tài khoản của bạn.',
}: PersonalProfilePanelProps) {
  const { currentUser, departments, doctors, updateOwnProfile, notify } = useApp();

  const [isForeignProfile, setIsForeignProfile] = useState(false);
  const [profileDialCode, setProfileDialCode] = useState('+82');
  const [customProfileDialCode, setCustomProfileDialCode] = useState('+');
  const [profileFullName, setProfileFullName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileDob, setProfileDob] = useState('');
  const [profileGender, setProfileGender] = useState<'Nam' | 'Nữ' | 'Khác'>('Nam');
  const [profileCccd, setProfileCccd] = useState('');
  const [profileInsurance, setProfileInsurance] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileAddress, setProfileAddress] = useState('');

  const [wantChangePassword, setWantChangePassword] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmNewPw, setConfirmNewPw] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    const parsed = parseInternationalPhone(currentUser.phone || '');
    setIsForeignProfile(parsed.isForeign);
    if (parsed.isForeign) {
      const inPreset = COUNTRY_DIAL_CODES.some((c) => c.code === parsed.dialCode);
      setProfileDialCode(inPreset ? parsed.dialCode : 'custom');
      if (!inPreset) setCustomProfileDialCode(parsed.dialCode);
    } else {
      setProfileDialCode('+82');
      setCustomProfileDialCode('+');
    }
    setProfileFullName(currentUser.fullName || '');
    setProfilePhone(parsed.localNumber);
    setProfileDob(currentUser.dob || '');
    setProfileGender(currentUser.gender || 'Nam');
    setProfileCccd(currentUser.cccd || '');
    setProfileInsurance(currentUser.insuranceCode || '');
    setProfileEmail(currentUser.email || '');
    setProfileAddress(currentUser.address || '');
  }, [currentUser]);

  if (!currentUser) return null;

  const todayStr = new Date().toISOString().split('T')[0];

  const roleLabel =
    currentUser.role === 'Admin'
      ? 'Quản trị viên (Admin)'
      : currentUser.role === 'Doctor'
      ? 'Bác sĩ chuyên khoa'
      : currentUser.role === 'Receptionist'
      ? 'Lễ tân tiếp đón'
      : 'Bệnh nhân';

  const linkedDeptName = currentUser.specialtyId
    ? departments.find((d) => d.id === currentUser.specialtyId)?.name || currentUser.specialtyId
    : '';

  const linkedDoctor =
    currentUser.role === 'Doctor'
      ? doctors.find(
          (d) =>
            d.id.toLowerCase() === currentUser.username.trim().toLowerCase() ||
            (d.doctorCode && d.doctorCode.toLowerCase() === currentUser.username.trim().toLowerCase()) ||
            d.name.trim().toLowerCase() === currentUser.fullName.trim().toLowerCase()
        )
      : undefined;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingProfile) return;
    setProfileError('');
    setProfileSuccess('');

    if (!profileFullName.trim()) {
      setProfileError('Vui lòng nhập họ và tên!');
      return;
    }

    const activeDial = profileDialCode === 'custom' ? customProfileDialCode : profileDialCode;
    const formattedPhone = isForeignProfile
      ? formatInternationalPhone(activeDial, profilePhone)
      : profilePhone.trim();

    const phoneErr = validatePhone(formattedPhone, isForeignProfile);
    if (phoneErr) {
      setProfileError(phoneErr);
      return;
    }

    if (profileCccd.trim()) {
      const cccdErr = validateCccd(profileCccd, false, isForeignProfile);
      if (cccdErr) {
        setProfileError(cccdErr);
        return;
      }
    }

    if (profileInsurance.trim()) {
      const bhytErr = validateBhyt(profileInsurance, false);
      if (bhytErr) {
        setProfileError(bhytErr);
        return;
      }
    }

    if (wantChangePassword) {
      if (!currentPw) {
        setProfileError('Vui lòng nhập mật khẩu hiện tại để đổi mật khẩu mới!');
        return;
      }
      const pwErr = validatePassword(newPw);
      if (pwErr) {
        setProfileError(pwErr);
        return;
      }
      if (newPw !== confirmNewPw) {
        setProfileError('Xác nhận mật khẩu mới chưa khớp!');
        return;
      }
    }

    setIsSavingProfile(true);
    try {
      await updateOwnProfile({
        fullName: profileFullName.trim(),
        phone: formattedPhone,
        email: profileEmail.trim(),
        dob: profileDob,
        gender: profileGender,
        cccd: profileCccd.trim().toUpperCase(),
        insuranceCode: profileInsurance.trim().toUpperCase(),
        address: profileAddress.trim(),
        currentPassword: wantChangePassword ? currentPw : undefined,
        newPassword: wantChangePassword ? newPw.trim() : undefined,
      });
      setProfileSuccess('Đã lưu cập nhật thông tin tài khoản cá nhân thành công!');
      notify('Cập nhật thông tin cá nhân thành công!', 'success');
      if (wantChangePassword) {
        setWantChangePassword(false);
        setCurrentPw('');
        setNewPw('');
        setConfirmNewPw('');
      }
    } catch (err: any) {
      setProfileError(err?.message || 'Không thể cập nhật thông tin cá nhân.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-left">
      <form
        onSubmit={handleSaveProfile}
        className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 md:p-7 shadow-sm space-y-5"
      >
        <div className="border-b border-slate-100 pb-4">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <UserCog size={18} className="text-teal-600" />
            <span>{title}</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
        </div>

        {profileError && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold">
            {profileError}
          </div>
        )}

        {profileSuccess && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}

        {/* Nationality Switch */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-slate-800 block">Định dạng SĐT &amp; Giấy tờ</span>
            <span className="text-[11px] text-slate-500">
              Chọn Việt Nam (+84) hoặc Nước ngoài (+đầu số quốc gia).
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsForeignProfile(false);
                setProfilePhone(sanitizePhoneInput(profilePhone));
                setProfileCccd(sanitizeCccdInput(profileCccd));
                setProfileError('');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                !isForeignProfile
                  ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Việt Nam (+84)
            </button>
            <button
              type="button"
              onClick={() => {
                setIsForeignProfile(true);
                setProfilePhone(sanitizeForeignLocalPhoneInput(profilePhone));
                setProfileCccd(sanitizePassportInput(profileCccd));
                setProfileError('');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                isForeignProfile
                  ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Globe size={14} />
              <span>Nước ngoài (+...)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">
              Họ và tên <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                value={profileFullName}
                onChange={(e) => setProfileFullName(e.target.value)}
                placeholder="Nhập họ và tên"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-11"
              />
            </div>
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">
              Số điện thoại liên hệ <span className="text-rose-500">*</span>
            </label>
            {isForeignProfile ? (
              <div className="space-y-1">
                <div className="flex gap-2">
                  <select
                    value={profileDialCode}
                    onChange={(e) => setProfileDialCode(e.target.value)}
                    className="w-32 shrink-0 px-2.5 py-2.5 border border-slate-200 rounded-xl font-mono bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-11"
                  >
                    {COUNTRY_DIAL_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                    <option value="custom">Khác (+...)</option>
                  </select>
                  {profileDialCode === 'custom' && (
                    <input
                      type="text"
                      maxLength={5}
                      placeholder="+84"
                      value={customProfileDialCode}
                      onChange={(e) => setCustomProfileDialCode(sanitizeDialCodeInput(e.target.value))}
                      className="w-20 shrink-0 px-2.5 py-2.5 border border-slate-200 rounded-xl font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-11"
                    />
                  )}
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={12}
                    required
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(sanitizeForeignLocalPhoneInput(e.target.value))}
                    placeholder="1012345678"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-11"
                  />
                </div>
                <p className="text-[11px] text-slate-400">{FOREIGN_PHONE_HINT}</p>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(sanitizePhoneInput(e.target.value))}
                    placeholder="0912345678"
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-11"
                  />
                </div>
                <p className="text-[11px] text-slate-400">{PHONE_HINT}</p>
              </>
            )}
          </div>

          {/* DOB */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">Ngày tháng năm sinh</label>
            <input
              type="date"
              max={todayStr}
              value={profileDob}
              onChange={(e) => setProfileDob(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-11 cursor-pointer"
            />
          </div>

          {/* Gender */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">Giới tính</label>
            <div className="grid grid-cols-3 gap-2">
              {(['Nam', 'Nữ', 'Khác'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setProfileGender(g)}
                  className={`py-2.5 rounded-xl font-bold border transition-all text-center cursor-pointer min-h-11 ${
                    profileGender === g
                      ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* CCCD / Passport */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">
              {isForeignProfile ? 'Số Hộ chiếu (Passport)' : 'Số CCCD / Mã định danh'}
            </label>
            <div className="relative">
              <FileText size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                inputMode={isForeignProfile ? 'text' : 'numeric'}
                maxLength={isForeignProfile ? 15 : 12}
                value={profileCccd}
                onChange={(e) =>
                  setProfileCccd(
                    isForeignProfile
                      ? sanitizePassportInput(e.target.value)
                      : sanitizeCccdInput(e.target.value)
                  )
                }
                placeholder={isForeignProfile ? 'VD: M12345678' : 'VD: 031095012345'}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-11"
              />
            </div>
            <p className="text-[11px] text-slate-400">{isForeignProfile ? PASSPORT_HINT : CCCD_HINT}</p>
          </div>

          {/* BHYT */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">Mã số Thẻ BHYT (nếu có)</label>
            <div className="relative">
              <ShieldCheck size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                maxLength={15}
                value={profileInsurance}
                onChange={(e) => setProfileInsurance(sanitizeBhytInput(e.target.value))}
                placeholder="VD: GD4797912345678"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl font-mono uppercase text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-11"
              />
            </div>
            <p className="text-[11px] text-slate-400">{BHYT_HINT}</p>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">Địa chỉ Email</label>
            <div className="relative">
              <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                placeholder="VD: canbo@bvdkthuynguyen.vn"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-11"
              />
            </div>
          </div>

          {/* Address */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">Địa chỉ liên hệ</label>
            <div className="relative">
              <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={profileAddress}
                onChange={(e) => setProfileAddress(e.target.value)}
                placeholder="Thủy Sơn, Thủy Nguyên, Hải Phòng"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-11"
              />
            </div>
          </div>
        </div>

        {/* Password change box */}
        <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4">
          <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <KeyRound size={15} className="text-teal-600" />
              <span>Đổi mật khẩu đăng nhập</span>
            </div>
            <input
              type="checkbox"
              checked={wantChangePassword}
              onChange={(e) => {
                setWantChangePassword(e.target.checked);
                setProfileError('');
              }}
              className="w-4 h-4 accent-teal-600 rounded cursor-pointer"
            />
          </label>

          {wantChangePassword && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-200 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Mật khẩu hiện tại *</label>
                <div className="relative">
                  <input
                    type={showCurrentPw ? 'text' : 'password'}
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    placeholder="Nhập mật khẩu hiện tại"
                    className="w-full pl-3.5 pr-9 py-2.5 border border-slate-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showCurrentPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Mật khẩu mới *</label>
                <div className="relative">
                  <input
                    type={showNewPw ? 'text' : 'password'}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="VD: Abcd@1234"
                    className="w-full pl-3.5 pr-9 py-2.5 border border-slate-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Nhập lại mật khẩu mới *</label>
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={confirmNewPw}
                  onChange={(e) => setConfirmNewPw(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full px-3.5 py-2.5 border border-slate-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <p className="md:col-span-3 text-[11px] text-slate-500">{PASSWORD_HINT}</p>
            </div>
          )}
        </div>

        <div className="pt-2 flex justify-end border-t border-slate-100">
          <button
            type="submit"
            disabled={isSavingProfile}
            className="px-6 py-3 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 disabled:opacity-60 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer inline-flex items-center gap-2 transition-all"
          >
            <Save size={15} />
            <span>{isSavingProfile ? 'Đang lưu...' : 'Lưu Thông Tin Cá Nhân'}</span>
          </button>
        </div>
      </form>

      {/* Account Summary Sidebar */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Hồ Sơ Tài Khoản
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {currentUser.status === 'Active' ? 'Đang hoạt động' : 'Đã khóa'}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Vai trò:</span>
              <span className="font-bold text-teal-700 text-right">{roleLabel}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Mã tài khoản:</span>
              <span className="font-mono font-bold text-slate-800">{currentUser.id}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Tên đăng nhập:</span>
              <span className="font-mono font-bold text-teal-700">{currentUser.username}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Họ và tên:</span>
              <span className="font-bold text-slate-800 text-right">{currentUser.fullName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Số điện thoại:</span>
              <span className="font-mono text-slate-700 text-right">{currentUser.phone || 'Chưa cập nhật'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Ngày sinh / Giới tính:</span>
              <span className="text-slate-700 text-right">
                {currentUser.dob || 'Chưa cập nhật'} · {currentUser.gender || 'Chưa chọn'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">CCCD / Hộ chiếu:</span>
              <span className="font-mono text-slate-700 text-right">{currentUser.cccd || 'Chưa cập nhật'}</span>
            </div>
            {linkedDeptName && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Chuyên khoa:</span>
                <span className="font-semibold text-slate-700 text-right">{linkedDeptName}</span>
              </div>
            )}
            {linkedDoctor?.room && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Phòng khám phụ trách:</span>
                <span className="font-semibold text-teal-700 text-right">{linkedDoctor.room}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
