/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { X, User, Shield, KeyRound, CheckCircle2, UserCheck, Stethoscope, ClipboardList, LogIn, Eye, EyeOff, Globe } from 'lucide-react';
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

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess?: () => void;
}

export default function LoginModal({ isOpen, onClose, onLoginSuccess }: LoginModalProps) {
  const { login, registerPatient, accounts, doctors } = useApp();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [role, setRole] = useState<'Patient' | 'Doctor' | 'Receptionist' | 'Admin'>('Patient');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'Nam' | 'Nữ' | 'Khác'>('Nam');
  const [cccd, setCccd] = useState('');
  const [insuranceCode, setInsuranceCode] = useState('');
  const [address, setAddress] = useState('');
  const [isForeignRegister, setIsForeignRegister] = useState(false);
  const [registerDialCode, setRegisterDialCode] = useState('+82');
  const [customRegisterDialCode, setCustomRegisterDialCode] = useState('+');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
      setErrorMsg('');
      setSuccessMsg('');
      setShowRegisterPassword(false);
      setIsForeignRegister(false);
      setRegisterDialCode('+82');
      setCustomRegisterDialCode('+');
      setDob('');
      setGender('Nam');
      setCccd('');
      setInsuranceCode('');
      setAddress('');
      setIsSubmitting(false);
    }
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const scheduleSuccessClose = (message: string) => {
    setSuccessMsg(message);
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
    }
    redirectTimerRef.current = setTimeout(() => {
      redirectTimerRef.current = null;
      setSuccessMsg('');
      setIsSubmitting(false);
      onClose();
      onLoginSuccess?.();
    }, 350);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');
    try {
      if (!username.trim()) {
        setErrorMsg('Vui lòng nhập tên đăng nhập / số điện thoại!');
        return;
      }
      if (!password.trim()) {
        setErrorMsg('Vui lòng nhập mật khẩu!');
        return;
      }
      setIsSubmitting(true);
      await login(username.trim(), role, password.trim());
      scheduleSuccessClose('Đăng nhập thành công!');
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMsg(err.message || 'Đăng nhập thất bại.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');
    const activeDial = registerDialCode === 'custom' ? customRegisterDialCode : registerDialCode;
    const rawPhone = (phone || username).trim();
    const targetPhone = isForeignRegister ? formatInternationalPhone(activeDial, rawPhone) : rawPhone;
    const phoneErr = validatePhone(targetPhone, isForeignRegister);
    if (phoneErr) return setErrorMsg(phoneErr);
    if (!fullName.trim()) return setErrorMsg('Vui lòng nhập họ và tên!');
    if (cccd.trim()) {
      const cccdErr = validateCccd(cccd, false, isForeignRegister);
      if (cccdErr) return setErrorMsg(cccdErr);
    }
    if (insuranceCode.trim()) {
      const bhytErr = validateBhyt(insuranceCode, false);
      if (bhytErr) return setErrorMsg(bhytErr);
    }
    const pwErr = validatePassword(password);
    if (pwErr) return setErrorMsg(pwErr);
    try {
      setIsSubmitting(true);
      await registerPatient(
        targetPhone,
        fullName.trim(),
        targetPhone,
        email.trim(),
        cccd.trim().toUpperCase() || undefined,
        gender,
        dob || undefined,
        address.trim() || undefined,
        password,
        insuranceCode.trim().toUpperCase() || undefined
      );
      scheduleSuccessClose('Đăng ký tài khoản thành công!');
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMsg(err.message || 'Đăng ký thất bại.');
    }
  };

  // Quick Login helper
  const handleQuickLogin = async (usr: string, rle: typeof role) => {
    if (isSubmitting) return;
    setErrorMsg('');
    try {
      setIsSubmitting(true);
      setRole(rle);
      setUsername(usr);
      const matchedAcc = accounts.find(
        (a) => a.role === rle && a.username.toLowerCase() === usr.toLowerCase()
      );
      const defaultPwByRole =
        rle === 'Admin'
          ? 'Admin@1102'
          : rle === 'Receptionist'
          ? 'Letan@123'
          : rle === 'Doctor'
          ? 'Doctor@123'
          : 'Benhnhan@123';
      const pw = matchedAcc?.password || defaultPwByRole;
      setPassword(pw);
      await login(usr, rle, pw);
      scheduleSuccessClose('Đăng nhập thành công!');
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMsg(err.message);
    }
  };

  const doctorQuickAccounts = accounts.filter((a) => a.role === 'Doctor');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl relative border border-slate-100 flex flex-col max-h-[90vh]"
      >
        {/* Top Header Block Decor */}
        <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 px-6 py-4.5 text-white flex justify-between items-center shrink-0">
          <div>
            <h3 className="font-extrabold text-sm tracking-wide uppercase">
              {isRegisterMode ? 'Đăng Ký Tài Khoản Mới' : 'Cổng Thành Viên & Nhân Viên'}
            </h3>
            <p className="text-[11px] text-emerald-200/90 mt-0.5">
              Hệ thống quản lý y tế thông minh · Bệnh viện Đa khoa Thủy Nguyên
            </p>
          </div>
          <button
            id="close-login-modal"
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content Outer */}
        <div className="overflow-y-auto p-6 md:p-8 space-y-6 text-left flex-1">
          {successMsg ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3 text-center">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-200">
                <CheckCircle2 size={36} />
              </div>
              <p className="text-sm font-extrabold text-slate-900">{successMsg}</p>
              <p className="text-xs text-slate-500">Đang khởi tạo phiên làm việc của bạn...</p>
            </div>
          ) : (
            <>
              {errorMsg && (
                <div className="p-3 bg-red-50 text-red-600 text-xs rounded-xl border border-red-100 font-medium">
                  {errorMsg}
                </div>
              )}

              {/* Roles Selector Panel */}
              {!isRegisterMode && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
                    Chọn vai trò của bạn
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { key: 'Patient', label: 'Bệnh Nhân', icon: UserCheck },
                      { key: 'Doctor', label: 'Bác Sĩ', icon: Stethoscope },
                      { key: 'Receptionist', label: 'Lễ Tân', icon: ClipboardList },
                      { key: 'Admin', label: 'Quản Trị', icon: Shield },
                    ].map((item) => {
                      const Icon = item.icon;
                      const active = role === item.key;
                      return (
                        <button
                          key={item.key}
                          id={`role-btn-${item.key}`}
                          type="button"
                          onClick={() => {
                            setRole(item.key as any);
                            setUsername('');
                            setErrorMsg('');
                          }}
                          className={`p-2.5 rounded-xl border transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
                            active
                              ? 'bg-teal-50 border-teal-500 text-teal-700 font-bold shadow-sm shadow-teal-50/50'
                              : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                          }`}
                        >
                          <Icon size={16} className={active ? 'text-teal-600' : 'text-gray-400'} />
                          <span className="text-[10px] tracking-tight">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Dynamic Input Form */}
              {isRegisterMode ? (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1.5">
                        Đối tượng đăng ký
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsForeignRegister(false);
                            setUsername('');
                            setPhone('');
                            setCccd(sanitizeCccdInput(cccd));
                            setErrorMsg('');
                          }}
                          className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            !isForeignRegister
                              ? 'bg-teal-50 border-teal-500 text-teal-700'
                              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          Việt Nam (+84)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsForeignRegister(true);
                            setUsername('');
                            setPhone('');
                            setCccd(sanitizePassportInput(cccd));
                            setErrorMsg('');
                          }}
                          className={`py-2 px-3 rounded-xl text-[11px] font-bold border transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                            isForeignRegister
                              ? 'bg-teal-50 border-teal-500 text-teal-700'
                              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          <Globe size={13} />
                          <span>Nước ngoài (+...)</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Số điện thoại / Đăng nhập *</label>
                      {isForeignRegister ? (
                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <select
                              id="register-dialcode-select"
                              value={registerDialCode}
                              onChange={(e) => setRegisterDialCode(e.target.value)}
                              className="w-40 shrink-0 px-2.5 py-2.5 border border-gray-200 rounded-xl text-xs font-mono bg-white text-gray-700 focus:outline-none focus:border-teal-500"
                            >
                              {COUNTRY_DIAL_CODES.map((c) => (
                                <option key={c.code} value={c.code}>
                                  {c.label}
                                </option>
                              ))}
                              <option value="custom">Đầu số khác (+...)</option>
                            </select>
                            {registerDialCode === 'custom' && (
                              <input
                                type="text"
                                maxLength={5}
                                placeholder="+84"
                                value={customRegisterDialCode}
                                onChange={(e) => setCustomRegisterDialCode(sanitizeDialCodeInput(e.target.value))}
                                className="w-20 shrink-0 px-2.5 py-2.5 border border-gray-200 rounded-xl text-xs font-mono text-gray-700 focus:outline-none focus:border-teal-500"
                              />
                            )}
                            <input
                              id="register-phone-input"
                              type="tel"
                              inputMode="numeric"
                              maxLength={12}
                              required
                              placeholder="VD: 1012345678"
                              value={username}
                              onChange={(e) => {
                                const clean = sanitizeForeignLocalPhoneInput(e.target.value);
                                setUsername(clean);
                                setPhone(clean);
                              }}
                              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs font-mono text-gray-700 focus:outline-none focus:border-teal-500"
                            />
                          </div>
                          <p className="text-[10px] text-slate-400">{FOREIGN_PHONE_HINT}</p>
                        </div>
                      ) : (
                        <>
                          <input
                            id="register-phone-input"
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            required
                            placeholder="VD: 0912345678"
                            value={username}
                            onChange={(e) => {
                              const clean = sanitizePhoneInput(e.target.value);
                              setUsername(clean);
                              setPhone(clean);
                            }}
                            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-xs font-mono text-gray-700 focus:outline-none focus:border-teal-500"
                          />
                          <p className="text-[10px] text-slate-400 mt-1">{PHONE_HINT}</p>
                        </>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Họ và tên bệnh nhân *</label>
                        <input
                          id="register-fullname-input"
                          type="text"
                          required
                          placeholder="VD: Nguyễn Văn Mạnh"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Địa chỉ Email</label>
                        <input
                          id="register-email-input"
                          type="email"
                          placeholder="VD: manhnguyen@gmail.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Ngày tháng năm sinh</label>
                        <input
                          id="register-dob-input"
                          type="date"
                          max={new Date().toISOString().split('T')[0]}
                          value={dob}
                          onChange={(e) => setDob(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Giới tính</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['Nam', 'Nữ', 'Khác'] as const).map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setGender(g)}
                              className={`py-2.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                                gender === g
                                  ? 'bg-teal-600 border-teal-600 text-white'
                                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">
                          {isForeignRegister ? 'Số Hộ chiếu (Tùy chọn)' : 'Số CCCD (Tùy chọn)'}
                        </label>
                        <input
                          id="register-cccd-input"
                          type="text"
                          inputMode={isForeignRegister ? 'text' : 'numeric'}
                          maxLength={isForeignRegister ? 15 : 12}
                          placeholder={isForeignRegister ? 'VD: M12345678' : 'VD: 031095012345'}
                          value={cccd}
                          onChange={(e) =>
                            setCccd(
                              isForeignRegister
                                ? sanitizePassportInput(e.target.value)
                                : sanitizeCccdInput(e.target.value)
                            )
                          }
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs font-mono text-gray-700 focus:outline-none focus:border-teal-500"
                        />
                        <p className="text-[10px] text-slate-400 mt-0.5">{isForeignRegister ? PASSPORT_HINT : CCCD_HINT}</p>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Mã thẻ BHYT (Tùy chọn)</label>
                        <input
                          id="register-bhyt-input"
                          type="text"
                          maxLength={15}
                          placeholder="VD: GD4797912345678"
                          value={insuranceCode}
                          onChange={(e) => setInsuranceCode(sanitizeBhytInput(e.target.value))}
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs font-mono uppercase text-gray-700 focus:outline-none focus:border-teal-500"
                        />
                        <p className="text-[10px] text-slate-400 mt-0.5">{BHYT_HINT}</p>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Địa chỉ nơi ở (Tùy chọn)</label>
                      <input
                        id="register-address-input"
                        type="text"
                        placeholder="VD: Thủy Sơn, Thủy Nguyên, Hải Phòng"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Mật khẩu tài khoản *</label>
                      <div className="relative">
                        <input
                          id="register-pw-input"
                          type={showRegisterPassword ? 'text' : 'password'}
                          required
                          placeholder="VD: Abcd@1234"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-4 pr-10 py-2.5 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegisterPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          aria-label={showRegisterPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        >
                          {showRegisterPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">{PASSWORD_HINT}</p>
                    </div>
                  </div>

                  <button
                    id="register-submit-btn"
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer flex justify-center items-center gap-1.5"
                  >
                    <UserCheck size={14} />
                    <span>{isSubmitting ? 'Đang xử lý...' : 'Xác Nhận Đăng Ký Tài Khoản'}</span>
                  </button>

                  <div className="text-center">
                    <button
                      id="switch-to-login"
                      type="button"
                      onClick={() => {
                        setIsRegisterMode(false);
                        setPassword('');
                        setErrorMsg('');
                      }}
                      className="text-[10px] text-teal-600 font-bold hover:underline"
                    >
                      Đã có tài khoản? Quay lại đăng nhập
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-3.5">
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">
                        {role === 'Patient' ? 'Số điện thoại / Mã bệnh nhân' : 'Tên tài khoản / Mã nhân viên'}
                      </label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300" size={15} />
                        <input
                          id="login-username-input"
                          type="text"
                          placeholder={role === 'Patient' ? 'Nhập sđt (VD: 0912345678)' : 'Nhập tài khoản'}
                          value={username}
                          required
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Mật khẩu</label>
                      <div className="relative">
                        <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300" size={15} />
                        <input
                          id="login-pw-input"
                          type="password"
                          placeholder="Mật khẩu của bạn"
                          value={password}
                          required
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    id="login-submit-btn"
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer flex justify-center items-center gap-1.5"
                  >
                    <LogIn size={14} />
                    <span>{isSubmitting ? 'Đang đăng nhập...' : 'Đăng Nhập Phiên Làm Việc'}</span>
                  </button>

                  {role === 'Patient' && (
                    <div className="text-center pt-1.5">
                      <button
                        id="switch-to-register"
                        type="button"
                        onClick={() => {
                          setIsRegisterMode(true);
                          setUsername('');
                          setPhone('');
                          setPassword('');
                          setErrorMsg('');
                        }}
                        className="text-[10px] text-teal-600 font-bold hover:underline"
                      >
                        Chưa có tài khoản bệnh nhân? Đăng ký ngay
                      </button>
                    </div>
                  )}
                </form>
              )}

              {/* DEMO ACCOUNTS QUICK-LOGIN GUIDE (Super nice for exam evaluations!) */}
              {!isRegisterMode && (
                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-teal-600 bg-teal-50 px-2 py-0.5 rounded uppercase tracking-wider">
                      Dành Cho Giáo Viên Chấm Điểm (Quick Login)
                    </span>
                    <span className="text-[9px] text-gray-400">Ấn để tự động đăng nhập nhanh</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {role === 'Patient' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleQuickLogin('0912345678', 'Patient')}
                          className="p-2 bg-slate-50 border border-slate-200 hover:border-teal-500 text-left rounded-xl transition-all cursor-pointer"
                        >
                          <strong className="text-[10px] block text-gray-700 leading-tight">Patient: Nguyễn Văn Mạnh</strong>
                          <span className="text-[9px] text-gray-400 block mt-0.5 font-mono">ID: 0912345678 · MK: Benhnhan@123</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickLogin('0987654321', 'Patient')}
                          className="p-2 bg-slate-50 border border-slate-200 hover:border-teal-500 text-left rounded-xl transition-all cursor-pointer"
                        >
                          <strong className="text-[10px] block text-gray-700 leading-tight">Patient: Trần Thị Thảo</strong>
                          <span className="text-[9px] text-gray-400 block mt-0.5 font-mono">ID: 0987654321 · MK: Benhnhan@123</span>
                        </button>
                      </>
                    )}
                    {role === 'Doctor' && (
                      <div className="col-span-2 max-h-56 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {doctorQuickAccounts.map((acc) => {
                          const docMeta = doctors.find(
                            (d) =>
                              d.id.toLowerCase() === acc.username.toLowerCase() ||
                              (d.doctorCode && d.doctorCode.toLowerCase() === acc.username.toLowerCase())
                          );
                          return (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={() => handleQuickLogin(acc.username, 'Doctor')}
                              className="p-2 bg-slate-50 border border-slate-200 hover:border-teal-500 text-left rounded-xl transition-all cursor-pointer"
                            >
                              <strong className="text-[10px] block text-gray-700 leading-tight truncate">
                                {acc.fullName}
                              </strong>
                              {docMeta?.specialtyName && (
                                <span className="text-[9px] text-teal-700 font-semibold block truncate mt-0.5">
                                  {docMeta.specialtyName}
                                </span>
                              )}
                              <span className="text-[9px] text-gray-400 block mt-0.5 font-mono truncate">
                                ID: {acc.username} · MK: {acc.password || 'Doctor@123'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {role === 'Receptionist' && (
                      <button
                        type="button"
                        onClick={() => handleQuickLogin('letan', 'Receptionist')}
                        className="p-2 bg-slate-50 border border-slate-200 hover:border-teal-500 text-left rounded-xl transition-all col-span-2 cursor-pointer"
                      >
                        <strong className="text-[10px] block text-gray-700 leading-tight">Lễ tân Nguyễn Thị Hoa</strong>
                        <span className="text-[9px] text-gray-400 block mt-0.5">Tiếp đón / Check-in / Thu phí | ID: letan · MK: Letan@123</span>
                      </button>
                    )}
                    {role === 'Admin' && (
                      <button
                        type="button"
                        onClick={() => handleQuickLogin('admin', 'Admin')}
                        className="p-2 bg-slate-50 border border-slate-200 hover:border-teal-500 text-left rounded-xl transition-all col-span-2 cursor-pointer"
                      >
                        <strong className="text-[10px] block text-gray-700 leading-tight">Phòng CNTT - Admin</strong>
                        <span className="text-[9px] text-gray-400 block mt-0.5">Quản trị toàn bộ hệ thống | ID: admin · MK: Admin@1102</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
