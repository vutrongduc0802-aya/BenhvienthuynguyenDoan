/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar,
  User,
  Phone,
  Mail,
  FileText,
  Clock,
  ShieldAlert,
  CheckCircle2,
  Trash2,
  Info,
  ChevronRight,
  ChevronLeft,
  Globe,
} from 'lucide-react';
import { Booking, Schedule } from '../types';
import { useApp } from '../context/AppContext';
import ConfirmDialog from './ConfirmDialog';
import {
  BHYT_HINT,
  CCCD_HINT,
  COUNTRY_DIAL_CODES,
  FOREIGN_PHONE_HINT,
  PASSPORT_HINT,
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
  validatePhone,
} from '../utils/validation';

interface BookingFormProps {
  selectedDoctorId?: string;
  selectedDeptId?: string;
  clearSelection: () => void;
}

export default function BookingForm({
  selectedDoctorId = '',
  selectedDeptId = '',
  clearSelection,
}: BookingFormProps) {
  // Access global context
  const { addBooking, updateBookingStatus, updateOwnProfile, schedules, bookings, currentUser, doctors, departments, notify } = useApp();

  // Step tracker
  const [step, setStep] = useState(1);

  // Form Fields State
  const [deptId, setDeptId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [patientName, setPatientName] = useState('');
  const [isForeignPatient, setIsForeignPatient] = useState(false);
  const [countryDialCode, setCountryDialCode] = useState('+82');
  const [customDialCode, setCustomDialCode] = useState('+');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'Nam' | 'Nữ' | 'Khác'>('Nam');
  const [cccd, setCccd] = useState(''); // CCCD or Passport
  const [insuranceCode, setInsuranceCode] = useState('');
  const [reason, setReason] = useState('');

  // Local storage lists of existing bookings
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<Booking | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [isCancellingBooking, setIsCancellingBooking] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [syncProfileOnBooking, setSyncProfileOnBooking] = useState(false);

  // Sync parent doctor selection triggers
  useEffect(() => {
    if (selectedDeptId) {
      setDeptId(selectedDeptId);
    }
    if (selectedDoctorId) {
      setDoctorId(selectedDoctorId);
      setStep(1); // Reset to first step to enter remaining parameters
    }
  }, [selectedDoctorId, selectedDeptId]);

  // Autofill if logged in as Patient
  useEffect(() => {
    if (currentUser && currentUser.role === 'Patient') {
      const parsed = parseInternationalPhone(currentUser.phone || currentUser.username || '');
      setPatientName(currentUser.fullName || '');
      setIsForeignPatient(parsed.isForeign);
      if (parsed.isForeign) {
        const inPreset = COUNTRY_DIAL_CODES.some((c) => c.code === parsed.dialCode);
        setCountryDialCode(inPreset ? parsed.dialCode : 'custom');
        if (!inPreset) setCustomDialCode(parsed.dialCode);
      }
      setPatientPhone(parsed.localNumber);
      setPatientEmail(currentUser.email || '');
      setDob(currentUser.dob || '');
      setGender(currentUser.gender || 'Nam');
      setCccd(currentUser.cccd || '');
      setInsuranceCode(currentUser.insuranceCode || '');
      setSyncProfileOnBooking(!currentUser.dob || !currentUser.cccd);
    }
  }, [currentUser]);

  // Load existing bookings from LocalStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('thuy_nguyen_bookings');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setMyBookings(parsed);
        }
      }
    } catch (e) {
      console.error('Error loading bookings', e);
    }
  }, []);

  // Keep local bookings synced with live Firestore status (removing cancelled ones)
  useEffect(() => {
    if (bookings.length === 0) return;
    setMyBookings((prev) =>
      prev.filter((localItem) => {
        const remote = bookings.find((b) => b.id === localItem.id);
        return !remote || remote.status !== 'Cancelled';
      })
    );
  }, [bookings]);

  // Filter available doctors depending on selected department
  const filteredDoctors = doctors.filter((doc) => !deptId || doc.specialtyId === deptId);

  // Pre-set available morning and afternoon slots
  const timeSlots = [
    { value: '07:30', period: 'Sáng', range: '07:30-08:30' },
    { value: '08:30', period: 'Sáng', range: '08:30-09:30' },
    { value: '09:30', period: 'Sáng', range: '09:30-10:30' },
    { value: '13:30', period: 'Chiều', range: '13:30-14:30' },
    { value: '14:30', period: 'Chiều', range: '14:30-15:30' },
    { value: '15:30', period: 'Chiều', range: '15:30-16:30' },
  ];

  // Lookup schedule for selected doctor, date and timeSlot range (normalize whitespace around '-')
  const normalizeSlot = (val: string) => val.replace(/\s+/g, '');
  const getScheduleForSlot = (slotRange: string) => {
    if (!doctorId || !appointmentDate) return undefined;
    const target = normalizeSlot(slotRange);
    return schedules.find(
      (s) =>
        s.doctorId === doctorId &&
        s.date === appointmentDate &&
        normalizeSlot(s.timeSlot) === target
    );
  };

  const isScheduleUnavailable = (sch?: Schedule) => {
    if (!sch) return false;
    return (
      sch.currentPatients >= sch.maxPatients ||
      sch.status === 'Đã đầy' ||
      sch.status === 'Tạm hoãn' ||
      sch.status === 'Hoàn thành'
    );
  };

  useEffect(() => {
    if (!appointmentTime) return;
    const matchedSlot = timeSlots.find((t) => t.value === appointmentTime);
    if (!matchedSlot) return;
    const sch = getScheduleForSlot(matchedSlot.range);
    if (sch && isScheduleUnavailable(sch)) {
      setAppointmentTime('');
    }
  }, [doctorId, appointmentDate, schedules, appointmentTime]);

  const selectedDoctorObj = doctors.find((d) => d.id === doctorId);
  const selectedDoctorUnavailable =
    selectedDoctorObj &&
    (selectedDoctorObj.workStatus === 'Nghỉ phép' ||
      selectedDoctorObj.workStatus === 'Tạm nghỉ' ||
      selectedDoctorObj.workStatus === 'Đã nghỉ hưu');

  const handleNextStep = () => {
    if (step === 1) {
      if (!deptId) {
        notify('Vui lòng chọn Khoa khám chuyên môn!', 'error');
        return;
      }
      if (selectedDoctorUnavailable && selectedDoctorObj) {
        notify(
          `Bác sĩ ${selectedDoctorObj.name} hiện đang ở trạng thái "${selectedDoctorObj.workStatus}". Vui lòng chọn bác sĩ khác hoặc chọn bác sĩ trực ban của khoa!`,
          'error'
        );
        return;
      }
      if (!appointmentDate) {
        notify('Vui lòng chọn Ngày hẹn khám!', 'error');
        return;
      }
      if (!appointmentTime) {
        notify('Vui lòng chọn Khung giờ khám!', 'error');
        return;
      }
      // Check if selected slot is unavailable or fully booked
      const matchedSlot = timeSlots.find((t) => t.value === appointmentTime);
      if (matchedSlot) {
        const sch = getScheduleForSlot(matchedSlot.range);
        if (sch && isScheduleUnavailable(sch)) {
          notify(
            sch.status === 'Tạm hoãn' || sch.status === 'Hoàn thành'
              ? `Khung giờ "${matchedSlot.range}" của bác sĩ hiện đang "${sch.status}". Vui lòng chọn khung giờ khác!`
              : `Khung giờ "${matchedSlot.range}" của bác sĩ này đã đầy (${sch.maxPatients}/${sch.maxPatients}). Vui lòng chọn khung giờ khác!`,
            'error'
          );
          return;
        }
      }
    }
    setStep((prev) => prev + 1);
  };

  const handlePrevStep = () => {
    setStep((prev) => Math.max(1, prev - 1));
  };

  const executeBookingSubmit = () => {
    const departmentObj = departments.find((d) => d.id === deptId);
    const doctorObj = doctors.find((doc) => doc.id === doctorId);

    const matchedSlot = timeSlots.find((t) => t.value === appointmentTime);
    const matchedSchedule = matchedSlot ? getScheduleForSlot(matchedSlot.range) : undefined;

    const activeDial = countryDialCode === 'custom' ? customDialCode : countryDialCode;
    const formattedPhone = isForeignPatient
      ? formatInternationalPhone(activeDial, patientPhone)
      : patientPhone.trim();

    try {
      // Call standard context provider method to increment schedule patients and save
      const added = addBooking({
        patientName: patientName.trim(),
        patientPhone: formattedPhone,
        patientEmail: patientEmail.trim(),
        dob,
        gender,
        cccd: cccd.trim().toUpperCase(),
        appointmentDate,
        appointmentTime,
        departmentId: deptId,
        departmentName: departmentObj ? departmentObj.name : 'Khám Tổng Hợp',
        doctorId,
        doctorName: doctorObj ? doctorObj.name : 'Bác sĩ trực ban',
        reason: reason.trim() || 'Thăm khám sức khỏe tổng quát',
        insuranceCode: insuranceCode.trim().toUpperCase(),
        paymentAmount: 0,
        scheduleId: matchedSchedule?.id || '',
        patientAccountId: currentUser?.role === 'Patient' ? currentUser.id : undefined,
      });

      if (currentUser?.role === 'Patient' && syncProfileOnBooking) {
        updateOwnProfile({
          fullName: patientName.trim(),
          phone: formattedPhone,
          email: patientEmail.trim(),
          dob,
          gender,
          cccd: cccd.trim().toUpperCase(),
          insuranceCode: insuranceCode.trim().toUpperCase(),
          address: currentUser.address || '',
        }).catch((syncErr) => {
          console.error('Optional profile sync warning:', syncErr);
        });
      }

      const updated = [added, ...myBookings];
      setMyBookings(updated);
      localStorage.setItem('thuy_nguyen_bookings', JSON.stringify(updated));

      // Show receipt and clean fields
      setActiveReceipt(added);
      setStep(3); // Result confirmation screen
      clearFields();
      notify('Đặt lịch hẹn khám thành công!', 'success');
    } catch (err: any) {
      notify(err.message || 'Đăng ký thất bại do xung đột lịch đặt.', 'error');
    } finally {
      setShowSubmitConfirm(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!patientName.trim()) {
      notify('Vui lòng điền họ và tên!', 'error');
      return;
    }
    const activeDial = countryDialCode === 'custom' ? customDialCode : countryDialCode;
    const fullPhone = isForeignPatient
      ? formatInternationalPhone(activeDial, patientPhone)
      : patientPhone.trim();
    const phoneErr = validatePhone(fullPhone, isForeignPatient);
    if (phoneErr) {
      notify(phoneErr, 'error');
      return;
    }
    if (!dob) {
      notify('Vui lòng chọn ngày tháng năm sinh!', 'error');
      return;
    }
    const cccdErr = validateCccd(cccd, true, isForeignPatient);
    if (cccdErr) {
      notify(cccdErr, 'error');
      return;
    }
    const bhytErr = validateBhyt(insuranceCode, false);
    if (bhytErr) {
      notify(bhytErr, 'error');
      return;
    }

    setShowSubmitConfirm(true);
  };

  const clearFields = () => {
    setDeptId('');
    setDoctorId('');
    setAppointmentDate('');
    setAppointmentTime('');
    if (currentUser && currentUser.role === 'Patient') {
      const parsed = parseInternationalPhone(currentUser.phone || currentUser.username || '');
      setPatientName(currentUser.fullName || '');
      setIsForeignPatient(parsed.isForeign);
      setPatientPhone(parsed.localNumber);
      setPatientEmail(currentUser.email || '');
      setDob(currentUser.dob || '');
      setGender(currentUser.gender || 'Nam');
      setCccd(currentUser.cccd || '');
      setInsuranceCode(currentUser.insuranceCode || '');
    } else {
      setPatientName('');
      setIsForeignPatient(false);
      setCountryDialCode('+82');
      setCustomDialCode('+');
      setPatientPhone('');
      setPatientEmail('');
      setDob('');
      setGender('Nam');
      setCccd('');
      setInsuranceCode('');
    }
    setReason('');
    clearSelection();
  };

  const confirmCancelBooking = async () => {
    if (!confirmCancelId || isCancellingBooking) return;
    const bookingId = confirmCancelId;
    setIsCancellingBooking(true);
    try {
      await updateBookingStatus(bookingId, 'Cancelled');
      const updated = myBookings.filter((b) => b.id !== bookingId);
      setMyBookings(updated);
      localStorage.setItem('thuy_nguyen_bookings', JSON.stringify(updated));
      if (activeReceipt && activeReceipt.id === bookingId) {
        setActiveReceipt(null);
        setStep(1);
      }
      setConfirmCancelId(null);
      notify('Đã hủy phiếu đặt lịch hẹn thành công.', 'info');
    } catch (err: any) {
      notify(err?.message || 'Không thể hủy phiếu đặt lịch. Vui lòng thử lại.', 'error');
      setConfirmCancelId(null);
    } finally {
      setIsCancellingBooking(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <section id="dat-lich" className="pt-20 pb-24 bg-white">
      <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Section Heading informational block */}
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
          <span className="text-xs font-bold text-teal-700 uppercase tracking-widest block">
            Hệ Thống Đặt Lịch Trực Tuyến
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Đăng Ký Lịch Khám Bệnh
          </h2>
          <p className="text-xs md:text-sm text-slate-500 leading-relaxed">
            Chủ động đặt giờ khám trước để giảm thời gian chờ đợi tại bệnh viện. Hoàn tất đăng ký đơn giản chỉ trong 3 bước.
          </p>
        </div>

        {/* Layout with Form + Patient Current bookings checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Booking Wizard Module */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            {/* Step Indicators Headers */}
            <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex justify-between items-center select-none flex-wrap gap-3">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Phiếu Đăng Ký Trực Tuyến
              </span>
              <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl text-[11px] font-bold">
                <span className={`px-3 py-1.5 rounded-lg transition-colors ${
                  step === 1 ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
                }`}>
                  1. Dịch Vụ
                </span>
                <span className={`px-3 py-1.5 rounded-lg transition-colors ${
                  step === 2 ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
                }`}>
                  2. Thông Tin
                </span>
                <span className={`px-3 py-1.5 rounded-lg transition-colors ${
                  step === 3 ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600'
                }`}>
                  3. Hoàn Tất
                </span>
              </div>
            </div>

            <div className="p-6 md:p-8 text-left">
              <AnimatePresence mode="wait">
                {/* Step 1: Services setup selection */}
                {step === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-6"
                  >
                    <div className="bg-teal-50/30 border border-teal-100/50 p-4 rounded-xl flex gap-3 text-xs leading-relaxed text-teal-800">
                      <Info size={18} className="text-teal-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Lưu ý đặt lịch hẹn khám:</strong> Giờ khám hiển thị mang tính định hướng. Bệnh viện luôn có các chỉ tiêu phân bổ tiếp đón ưu tiên riêng dành cho người đăng ký trước tại website này.
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Department Select box */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block">
                          Khoa khám chuyên khoa <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="booking-dept-select"
                          value={deptId}
                          onChange={(e) => {
                            setDeptId(e.target.value);
                            setDoctorId(''); // Reset doctor when changing dept
                          }}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl text-xs text-gray-700 bg-white focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 min-h-11"
                        >
                          <option value="">-- Chọn chuyên khoa khám --</option>
                          {departments.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                              {dept.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Doctor Select field */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block text-left">
                          Bác sĩ yêu cầu (Không bắt buộc)
                        </label>
                        <select
                          id="booking-doctor-select"
                          value={doctorId}
                          onChange={(e) => setDoctorId(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl text-xs text-gray-700 bg-white focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 min-h-11"
                        >
                          <option value="">-- Bác sĩ trực ban của khoa (Phục vụ ngẫu nhiên) --</option>
                          {filteredDoctors.map((doc) => {
                            const statusLabel = doc.workStatus || 'Đang làm việc';
                            return (
                              <option key={doc.id} value={doc.id}>
                                {doc.name} ({doc.title} · {statusLabel})
                              </option>
                            );
                          })}
                        </select>
                        {selectedDoctorUnavailable && selectedDoctorObj && (
                          <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
                            Bác sĩ {selectedDoctorObj.name} hiện đang "{selectedDoctorObj.workStatus}". Vui lòng chọn bác sĩ khác để đặt lịch.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Appointment Date select */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block">
                          Chọn ngày hẹn <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="booking-date-input"
                            type="date"
                            min={todayStr}
                            value={appointmentDate}
                            onChange={(e) => setAppointmentDate(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 min-h-11 cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Appointment Time slots */}
                      <div className="space-y-2 text-left">
                        <label className="text-xs font-bold text-gray-700 block">
                          Chọn khung giờ dự kiến <span className="text-red-500">*</span>
                        </label>
                        {doctorId ? (
                          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 mb-2.5 text-[10px] text-gray-500 leading-tight">
                            💡 Chọn ngày hẹn ở bên trái để theo dõi đúng số chỗ còn trống cho từng ca tiếp nhận của bác sĩ.
                          </div>
                        ) : (
                          <div className="bg-amber-50/40 p-2.5 rounded-xl border border-amber-100/50 mb-2.5 text-[10px] text-amber-800 leading-tight">
                            ⚠️ Vui lòng chọn Bác sĩ cụ thể để kiểm tra chi tiết số ca tiếp nhận còn trống của từng khung giờ.
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          {timeSlots.map((slot) => {
                            const sch = getScheduleForSlot(slot.range);
                            const isUnavailable = isScheduleUnavailable(sch);
                            const remaining = sch ? Math.max(0, sch.maxPatients - sch.currentPatients) : 5;
                            const unavailableText =
                              sch?.status === 'Tạm hoãn'
                                ? 'Tạm hoãn'
                                : sch?.status === 'Hoàn thành'
                                ? 'Đã xong'
                                : 'Hết chỗ';
                            return (
                              <button
                                key={slot.value}
                                id={`slot-${slot.value}`}
                                type="button"
                                disabled={isUnavailable}
                                onClick={() => setAppointmentTime(slot.value)}
                                className={`p-2.5 rounded-xl text-[11px] font-bold border transition-all text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                                  isUnavailable
                                    ? 'bg-red-50 border-red-200 text-red-400 cursor-not-allowed opacity-60'
                                    : appointmentTime === slot.value
                                    ? 'bg-teal-600 border-teal-600 text-white shadow-md shadow-teal-50'
                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-teal-50/20 hover:border-teal-300'
                                }`}
                              >
                                <div className="text-xs font-sans tracking-tight font-black">{slot.value} ({slot.period})</div>
                                <span className={`text-[10px] font-bold block px-1.5 py-0.5 rounded-md ${
                                  isUnavailable
                                    ? 'bg-red-100 text-red-600'
                                    : appointmentTime === slot.value
                                    ? 'bg-white/20 text-white'
                                    : remaining === 1
                                    ? 'bg-amber-100 text-amber-800 font-bold'
                                    : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {isUnavailable ? unavailableText : `Còn ${remaining}/${sch ? sch.maxPatients : 5} chỗ`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-gray-100 flex justify-end">
                      <button
                        id="booking-step1-next"
                        type="button"
                        onClick={handleNextStep}
                        className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-1.5 transition-colors"
                      >
                        <span>Tiếp Tục Điền Thông Tin</span>
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* Step 2: Patient Registration Information entry */}
                {step === 2 && (
                  <form key="step-2" onSubmit={handleSubmit} className="space-y-6">
                    {/* Nationality Selector */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-left">
                        <span className="text-xs font-bold text-slate-800 block">Đối tượng / Quốc tịch bệnh nhân</span>
                        <span className="text-[11px] text-slate-500">
                          Chọn “Bệnh nhân nước ngoài” để nhập đầu số điện thoại quốc gia và số Hộ chiếu.
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 shrink-0">
                        <button
                          id="nationality-vn-btn"
                          type="button"
                          onClick={() => {
                            setIsForeignPatient(false);
                            setPatientPhone(sanitizePhoneInput(patientPhone));
                            setCccd(sanitizeCccdInput(cccd));
                          }}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            !isForeignPatient
                              ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          Việt Nam (+84)
                        </button>
                        <button
                          id="nationality-foreign-btn"
                          type="button"
                          onClick={() => {
                            setIsForeignPatient(true);
                            setPatientPhone(sanitizeForeignLocalPhoneInput(patientPhone));
                            setCccd(sanitizePassportInput(cccd));
                          }}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                            isForeignPatient
                              ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Globe size={14} />
                          <span>Nước ngoài (+...)</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Name of applicant */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block">
                          Họ và tên bệnh nhân <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                          <input
                            id="patient-name-input"
                            type="text"
                            required
                            placeholder="Nguyễn Văn A"
                            value={patientName}
                            onChange={(e) => setPatientName(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                          />
                        </div>
                      </div>

                      {/* DOB */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block">
                          Ngày tháng năm sinh <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="patient-dob-input"
                          type="date"
                          required
                          max={todayStr}
                          value={dob}
                          onChange={(e) => setDob(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500 min-h-11 cursor-pointer"
                        />
                      </div>

                      {/* Gender Selector */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block">
                          Giới tính <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['Nam', 'Nữ', 'Khác'] as const).map((g) => (
                            <button
                              key={g}
                              id={`gender-${g}`}
                              type="button"
                              onClick={() => setGender(g)}
                              className={`py-2.5 rounded-lg text-xs font-bold border transition-all text-center cursor-pointer ${
                                gender === g
                                  ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Phone contact */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block">
                          Số điện thoại liên lạc <span className="text-red-500">*</span>
                        </label>
                        {isForeignPatient ? (
                          <div className="space-y-1.5">
                            <div className="flex gap-2">
                              <select
                                id="patient-dialcode-select"
                                value={countryDialCode}
                                onChange={(e) => setCountryDialCode(e.target.value)}
                                className="w-36 shrink-0 px-2.5 py-3 border border-gray-200 rounded-xl text-xs font-mono bg-white text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                              >
                                {COUNTRY_DIAL_CODES.map((c) => (
                                  <option key={c.code} value={c.code}>
                                    {c.label}
                                  </option>
                                ))}
                                <option value="custom">Đầu số khác (+...)</option>
                              </select>
                              {countryDialCode === 'custom' && (
                                <input
                                  id="patient-custom-dialcode-input"
                                  type="text"
                                  maxLength={5}
                                  placeholder="+84"
                                  value={customDialCode}
                                  onChange={(e) => setCustomDialCode(sanitizeDialCodeInput(e.target.value))}
                                  className="w-20 shrink-0 px-2.5 py-3 border border-gray-200 rounded-xl text-xs font-mono text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                                />
                              )}
                              <input
                                id="patient-phone-input"
                                type="tel"
                                inputMode="numeric"
                                maxLength={12}
                                required
                                placeholder="1012345678"
                                value={patientPhone}
                                onChange={(e) => setPatientPhone(sanitizeForeignLocalPhoneInput(e.target.value))}
                                className="w-full px-3.5 py-3 border border-gray-200 rounded-xl text-xs font-mono text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                              />
                            </div>
                            <p className="text-[11px] text-slate-400">{FOREIGN_PHONE_HINT}</p>
                          </div>
                        ) : (
                          <>
                            <div className="relative">
                              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                              <input
                                id="patient-phone-input"
                                type="tel"
                                inputMode="numeric"
                                maxLength={10}
                                required
                                placeholder="0912345678"
                                value={patientPhone}
                                onChange={(e) => setPatientPhone(sanitizePhoneInput(e.target.value))}
                                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-xs font-mono text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                              />
                            </div>
                            <p className="text-[11px] text-slate-400">{PHONE_HINT}</p>
                          </>
                        )}
                      </div>

                      {/* Email address */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block">
                          Địa chỉ Email (Nhận thông tin cứu xét)
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                          <input
                            id="patient-email-input"
                            type="email"
                            placeholder="lienhe@gmail.com"
                            value={patientEmail}
                            onChange={(e) => setPatientEmail(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                          />
                        </div>
                      </div>

                      {/* CCCD or Passport Patient Ident Number */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block">
                          {isForeignPatient ? 'Số Hộ chiếu (Passport)' : 'Số CCCD / Mã định danh'}{' '}
                          <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <FileText className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                          <input
                            id="patient-cccd-input"
                            type="text"
                            inputMode={isForeignPatient ? 'text' : 'numeric'}
                            maxLength={isForeignPatient ? 15 : 12}
                            required
                            placeholder={isForeignPatient ? 'VD: M12345678' : 'VD: 031095012345'}
                            value={cccd}
                            onChange={(e) =>
                              setCccd(
                                isForeignPatient
                                  ? sanitizePassportInput(e.target.value)
                                  : sanitizeCccdInput(e.target.value)
                              )
                            }
                            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-xs font-mono text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                          />
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {isForeignPatient ? PASSPORT_HINT : CCCD_HINT}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Insurance code */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block">
                          Mã số Thẻ Bảo hiểm y tế BHYT (Nếu áp dụng)
                        </label>
                        <div className="relative">
                          <FileText className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                          <input
                            id="patient-insurance-input"
                            type="text"
                            maxLength={15}
                            placeholder="VD: GD4797912345678"
                            value={insuranceCode}
                            onChange={(e) => setInsuranceCode(sanitizeBhytInput(e.target.value))}
                            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-xs font-mono uppercase text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                          />
                        </div>
                        <p className="text-[11px] text-slate-400">{BHYT_HINT}</p>
                      </div>

                      {/* Symptom / Medical reason */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-700 block">
                          Lý do khám / Triệu chứng bệnh lý sơ lược
                        </label>
                        <input
                          id="patient-reason-input"
                          type="text"
                          placeholder="VD: Kiểm tra tim mạch định kỳ, đau nhức họng..."
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-teal-500 min-h-11"
                        />
                      </div>
                    </div>

                    {currentUser?.role === 'Patient' && (
                      <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-teal-50/60 border border-teal-100 text-xs text-teal-900 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={syncProfileOnBooking}
                          onChange={(e) => setSyncProfileOnBooking(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-teal-600 rounded cursor-pointer shrink-0"
                        />
                        <span>
                          <strong className="font-bold block">Lưu cập nhật thông tin này vào Tài khoản cá nhân của tôi</strong>
                          <span className="text-[11px] text-teal-700">
                            Tự động đồng bộ Họ tên, SĐT, Ngày sinh, Giới tính, CCCD/Hộ chiếu, BHYT, Email vào mục Quản lý tài khoản cá nhân để dùng cho các lần khám sau.
                          </span>
                        </span>
                      </label>
                    )}

                    {/* Submit buttons */}
                    <div className="pt-6 border-t border-gray-100 flex items-center justify-between gap-4">
                      <button
                        id="booking-step2-prev"
                        type="button"
                        onClick={handlePrevStep}
                        className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-600 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1 transition-all"
                      >
                        <ChevronLeft size={14} />
                        <span>Quay Lại</span>
                      </button>

                      <button
                        id="booking-submit"
                        type="submit"
                        className="px-6 py-3 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-2 transition-transform"
                      >
                        <CheckCircle2 size={16} />
                        <span>Xác Nhận Đăng Ký Khám bệnh</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Step 3: Success Confirmation E-Ticket Printable Card */}
                {step === 3 && activeReceipt && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-6 text-center py-4"
                  >
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-200">
                        <CheckCircle2 size={32} />
                      </div>
                      <h3 className="text-lg font-extrabold text-gray-900">
                        Đặt Lịch Hẹn Khám Thành Công!
                      </h3>
                      <p className="text-xs text-gray-500 max-w-sm">
                        Phiếu tiếp đón thông minh của quý khách đã được khởi tạo và ghi vào sổ trực tuyến của bệnh viện.
                      </p>
                    </div>

                    {/* Real e-ticket card visual presentation */}
                    <div
                      id="medical-e-ticket"
                      className="max-w-md mx-auto bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-200 rounded-2xl overflow-hidden shadow-sm p-6 text-left relative"
                    >
                      {/* Top Header Ticket decor */}
                      <div className="border-b border-teal-200/60 pb-3 flex justify-between items-center mb-4">
                        <div className="flex items-center gap-1 text-[10px] font-extrabold text-teal-700 bg-teal-100 rounded-full px-2.5 py-0.5 uppercase tracking-wider">
                          <Clock size={10} />
                          <span>Hẹn Giờ Thông Minh</span>
                        </div>
                        <span className="font-mono text-xs font-bold text-gray-500">
                          {activeReceipt.id}
                        </span>
                      </div>

                      {/* Info lines */}
                      <div className="space-y-2.5 text-xs text-gray-700">
                        <div className="grid grid-cols-3">
                          <span className="text-gray-500">Bệnh nhân:</span>
                          <span className="col-span-2 font-bold text-gray-800">{activeReceipt.patientName}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-500">Điện thoại:</span>
                          <span className="col-span-2 font-mono font-medium">{activeReceipt.patientPhone}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-500 font-sans">Khoa Khám:</span>
                          <span className="col-span-2 font-semibold text-teal-700">{activeReceipt.departmentName}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-500">Bác sĩ:</span>
                          <span className="col-span-2 font-medium text-gray-800">{activeReceipt.doctorName}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-500">Thời gian hẹn:</span>
                          <span className="col-span-2 font-bold text-teal-800 bg-teal-100/80 px-2 py-0.5 rounded w-fit font-mono">
                            {activeReceipt.appointmentTime} | {activeReceipt.appointmentDate}
                          </span>
                        </div>
                        {activeReceipt.insuranceCode && (
                          <div className="grid grid-cols-3">
                            <span className="text-gray-500">Mã Thẻ BHYT:</span>
                            <span className="col-span-2 font-mono text-gray-600">{activeReceipt.insuranceCode}</span>
                          </div>
                        )}
                        <div className="grid grid-cols-3">
                          <span className="text-gray-500">Lý do khám:</span>
                          <span className="col-span-2 text-gray-600 italic">"{activeReceipt.reason}"</span>
                        </div>
                      </div>

                      {/* Queue Indicator Banner */}
                      <div className="mt-5 p-3.5 bg-white border border-teal-100 rounded-xl flex justify-between items-center">
                        <div>
                          <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Mã số Hẹn Giờ</span>
                          <strong className="text-teal-700 text-sm font-mono">{activeReceipt.queueNumber}</strong>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-gray-400 block">Thời gian tiếp đón tối ưu</span>
                          <span className="text-[10px] text-teal-600 font-bold">Vui lòng đến trước 15 phút</span>
                        </div>
                      </div>

                      {/* Barcode representation using simple styled lines */}
                      <div className="mt-4 flex flex-col items-center justify-center space-y-1 opacity-80 select-none">
                        <div className="flex gap-0.5 h-6">
                          {[1,2,4,1,3,1,2,1,4,1,2,3,1,1,2,4,1,3,1,2].map((w, i) => (
                            <span
                              key={i}
                              className="bg-black"
                              style={{ width: `${w}px` }}
                            />
                          ))}
                        </div>
                        <span className="text-[9px] font-mono text-gray-400">PATIENT-UID-CHECKIN</span>
                      </div>
                    </div>

                    <div className="pt-5 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <span className="text-[11px] text-slate-500 text-left">
                        Đăng ký lịch khám trực tuyến hoàn toàn <strong>miễn phí</strong>. Vui lòng xuất trình <strong>Mã phiếu / SĐT</strong> tại Quầy Lễ tân để Check-In khi đến khám.
                      </span>

                      <button
                        id="booking-finish-btn"
                        onClick={() => setStep(1)}
                        className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors shrink-0"
                      >
                        Tạo Đăng Ký Mới
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* List of current Active Bookings in LocalStorage */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-gray-50 border border-gray-200 rounded-3xl p-6 text-left">
              <h3 className="text-sm font-extrabold text-gray-800 mb-4 flex items-center gap-1.5">
                <Calendar size={16} className="text-teal-600" />
                <span>Lịch Đã Đặt Của Tôi ({myBookings.length})</span>
              </h3>

              {myBookings.length === 0 ? (
                <div className="py-8 text-center text-gray-400 space-y-2">
                  <span className="text-xs">Chưa ghi nhận lịch khám trực tuyến nào từ thiết bị này.</span>
                </div>
              ) : (
                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                  {myBookings.map((b) => (
                    <div
                      key={b.id}
                      id={`active-booking-item-${b.id}`}
                      className="p-4 bg-white border border-gray-200 hover:border-teal-200 rounded-xl transition-all relative group"
                    >
                      {/* Delete icon */}
                      <button
                        id={`cancel-booking-btn-${b.id}`}
                        type="button"
                        onClick={() => setConfirmCancelId(b.id)}
                        className="absolute top-3 right-3 text-gray-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                        title="Hủy lịch hẹn"
                      >
                        <Trash2 size={13} />
                      </button>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[9px] bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded font-bold">
                            {b.id}
                          </span>
                          <span className="font-mono text-[9px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-bold">
                            {b.queueNumber}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-gray-800 line-clamp-1 pr-6">
                          {b.patientName}
                        </h4>
                        <div className="text-[10px] text-gray-500 space-y-0.5">
                          <p className="line-clamp-1 font-semibold text-teal-700">{b.departmentName}</p>
                          <p className="font-mono">{b.appointmentTime} | {b.appointmentDate}</p>
                          <p className="line-clamp-1">Bác sĩ: {b.doctorName}</p>
                        </div>
                      </div>

                      {/* View Receipt button */}
                      <button
                        id={`view-receipt-btn-${b.id}`}
                        onClick={() => {
                          setActiveReceipt(b);
                          setStep(3);
                        }}
                        className="mt-3 text-[11px] font-bold text-teal-700 hover:text-teal-800 cursor-pointer block"
                      >
                        Xem phiếu điện tử →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* General FAQs banner */}
            <div className="p-6 bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950 text-white rounded-2xl text-left space-y-3.5 border border-slate-800 shadow-sm">
              <h4 className="text-xs font-extrabold tracking-wider uppercase text-emerald-300">
                Lưu ý Quy Trình Tiếp Đón
              </h4>
              <ul className="text-xs text-slate-200 space-y-2.5 leading-relaxed">
                <li className="flex gap-2.5">
                  <span className="h-5 w-5 bg-teal-500/20 text-emerald-300 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 font-mono">1</span>
                  <span>Quý khách vui lòng đến quầy tiếp đón số 01 (Khoa Khám Bệnh) để quét thẻ BHYT &amp; đối chiếu phiếu hẹn giờ.</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="h-5 w-5 bg-teal-500/20 text-emerald-300 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 font-mono">2</span>
                  <span>Nếu ho, sốt cao hoặc có triệu chứng cấp tính, vui lòng khai báo trực tiếp tại Luồng Sàng Lọc Cấp Cứu.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Non-blocking Cancel Booking Confirmation Modal */}
      {confirmCancelId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-sm rounded-3xl p-6 text-left space-y-4 shadow-xl">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3 text-red-600">
              <div className="p-2 bg-red-50 rounded-xl shrink-0">
                <ShieldAlert size={18} />
              </div>
              <h4 className="font-extrabold text-sm text-slate-800 uppercase tracking-wider">
                Xác nhận hủy lịch hẹn
              </h4>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Bạn có chắc chắn muốn hủy phiếu đặt lịch <strong className="font-mono text-slate-800">{confirmCancelId}</strong> này không?
            </p>
            <div className="pt-2 border-t border-slate-100 flex justify-end gap-2 text-xs">
              <button
                type="button"
                disabled={isCancellingBooking}
                onClick={() => setConfirmCancelId(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold rounded-xl cursor-pointer disabled:opacity-60"
              >
                Giữ lại
              </button>
              <button
                type="button"
                disabled={isCancellingBooking}
                onClick={confirmCancelBooking}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-60"
              >
                {isCancellingBooking ? 'Đang hủy...' : 'Đồng ý hủy'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Non-blocking Submit Booking Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showSubmitConfirm}
        title="Xác nhận đăng ký lịch khám"
        message={`Quý khách xác nhận đặt lịch khám cho "${patientName.trim()}" tại ${
          departments.find((d) => d.id === deptId)?.name || 'Khám Tổng Hợp'
        } (${selectedDoctorObj?.name || 'Bác sĩ trực ban'}) vào lúc ${appointmentTime} ngày ${appointmentDate}?`}
        tone="primary"
        confirmLabel="Xác nhận đặt lịch"
        onConfirm={executeBookingSubmit}
        onCancel={() => setShowSubmitConfirm(false)}
      />
    </section>
  );
}
