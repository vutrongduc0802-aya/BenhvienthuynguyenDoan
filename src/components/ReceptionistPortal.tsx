/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  Check,
  X,
  Printer,
  AlertCircle,
  UserCheck,
  UserPlus,
  Edit3,
  CalendarClock,
  ClipboardList,
  Clock,
  DoorOpen,
  Eye,
  Maximize2,
  UserSearch,
  Globe,
  UserCog,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Booking, Schedule } from '../types';
import ConfirmDialog from './ConfirmDialog';
import PatientSearchPanel, { PatientPresetData } from './PatientSearchPanel';
import PersonalProfilePanel from './PersonalProfilePanel';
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
  sanitizeFlexibleIdentityInput,
  sanitizeFlexiblePhoneInput,
  sanitizeForeignLocalPhoneInput,
  sanitizePassportInput,
  sanitizePhoneInput,
  validateBhyt,
  validateCccd,
  validateIdentityFlexible,
  validatePhone,
  validatePhoneFlexible,
} from '../utils/validation';

export type ReceptionSection = 'bookings' | 'schedules' | 'patients' | 'profile';

interface ReceptionistPortalProps {
  activeSection?: ReceptionSection;
  onSectionChange?: (section: ReceptionSection) => void;
  onViewScheduleDetail?: (scheduleId: string) => void;
  onViewFullSchedulesTable?: () => void;
}
type BookingFilterTab =
  | 'all'
  | 'pending'
  | 'confirmed'
  | 'checked-in'
  | 'completed'
  | 'cancelled';

const TIME_SLOT_PRESETS = [
  '07:30 - 08:30',
  '08:30 - 09:30',
  '09:30 - 10:30',
  '10:30 - 11:30',
  '13:30 - 14:30',
  '14:30 - 15:30',
  '15:30 - 16:30',
];

export default function ReceptionistPortal({
  activeSection: controlledSection,
  onSectionChange,
  onViewScheduleDetail,
  onViewFullSchedulesTable,
}: ReceptionistPortalProps = {}) {
  const {
    currentUser,
    bookings,
    schedules,
    doctors,
    departments,
    addBooking,
    updateBooking,
    updateBookingStatus,
    checkInPatient,
    notify,
  } = useApp();

  const [internalSection, setInternalSection] = useState<ReceptionSection>('bookings');
  const activeSection = controlledSection ?? internalSection;
  const setActiveSection = (sec: ReceptionSection) => {
    setInternalSection(sec);
    onSectionChange?.(sec);
  };
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveExamTab] = useState<BookingFilterTab>('all');

  // Schedule viewer filters
  const [schSearch, setSchSearch] = useState('');
  const [schDateFilter, setSchDateFilter] = useState('');
  const [schDeptFilter, setSchDeptFilter] = useState('');
  const [schStatusFilter, setSchStatusFilter] = useState('');

  // Action Modals
  const [printingTicket, setPrintingTicket] = useState<Booking | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    tone?: 'danger' | 'primary';
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  const openConfirm = (
    title: string,
    message: string,
    onConfirm: () => Promise<void> | void,
    tone?: 'danger' | 'primary'
  ) => {
    setConfirmState({ title, message, onConfirm, tone });
  };

  const handleRunConfirm = async () => {
    if (!confirmState || isConfirmLoading) return;
    setIsConfirmLoading(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch (err: any) {
      notify(err?.message || 'Thao tác không thành công. Vui lòng thử lại.', 'error');
    } finally {
      setIsConfirmLoading(false);
    }
  };

  // Walk-In Patient Registration Modal (No patient login required)
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInPatientName, setWalkInPatientName] = useState('');
  const [walkInIsForeign, setWalkInIsForeign] = useState(false);
  const [walkInDialCode, setWalkInDialCode] = useState('+82');
  const [walkInCustomDialCode, setWalkInCustomDialCode] = useState('+');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInEmail, setWalkInEmail] = useState('');
  const [walkInDob, setWalkInDob] = useState('');
  const [walkInGender, setWalkInGender] = useState<'Nam' | 'Nữ' | 'Khác'>('Nam');
  const [walkInCccd, setWalkInCccd] = useState('');
  const [walkInInsurance, setWalkInInsurance] = useState('');
  const [walkInDeptId, setWalkInDeptId] = useState(departments[0]?.id || 'noi-tong-hop');
  const [walkInDoctorId, setWalkInDoctorId] = useState('');
  const [walkInScheduleId, setWalkInScheduleId] = useState('');
  const [walkInDate, setWalkInDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [walkInTime, setWalkInTime] = useState('08:30');
  const [walkInReason, setWalkInReason] = useState('');
  const [walkInActionMode, setWalkInActionMode] = useState<'pending' | 'confirm' | 'checkin'>('checkin');
  const [isSavingWalkIn, setIsSavingWalkIn] = useState(false);

  // Edit Booking Modal
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [editPatientName, setEditPatientName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editDob, setEditDob] = useState('');
  const [editGender, setEditGender] = useState<'Nam' | 'Nữ' | 'Khác'>('Nam');
  const [editCccd, setEditCccd] = useState('');
  const [editInsurance, setEditInsurance] = useState('');
  const [editDeptId, setEditDeptId] = useState('');
  const [editDoctorId, setEditDoctorId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editStatus, setEditStatus] = useState<Booking['status']>('Pending');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const confirmedCount = bookings.filter((b) => b.status === 'Confirmed').length;
  const checkedInCount = bookings.filter((b) => b.status === 'Checked-In').length;
  const completedCount = bookings.filter((b) => b.status === 'Completed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'Cancelled').length;

  const openSchedulesCount = useMemo(
    () =>
      schedules.filter(
        (s) => (s.status || 'Đang mở') === 'Đang mở' && s.currentPatients < s.maxPatients
      ).length,
    [schedules]
  );

  // Filter bookings
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (activeTab === 'pending' && b.status !== 'Pending') return false;
      if (activeTab === 'confirmed' && b.status !== 'Confirmed') return false;
      if (activeTab === 'checked-in' && b.status !== 'Checked-In') return false;
      if (activeTab === 'completed' && b.status !== 'Completed') return false;
      if (activeTab === 'cancelled' && b.status !== 'Cancelled') return false;

      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        b.patientName.toLowerCase().includes(term) ||
        b.patientPhone.includes(term) ||
        b.id.toLowerCase().includes(term) ||
        (b.cccd && b.cccd.toLowerCase().includes(term)) ||
        (b.insuranceCode && b.insuranceCode.toLowerCase().includes(term)) ||
        b.departmentName.toLowerCase().includes(term) ||
        b.doctorName.toLowerCase().includes(term)
      );
    });
  }, [bookings, activeTab, searchTerm]);

  // Filter schedules for Receptionist viewer
  const filteredSchedules = useMemo(() => {
    return [...schedules]
      .sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`))
      .filter((s) => {
        if (schDateFilter && s.date !== schDateFilter) return false;
        if (schDeptFilter) {
          const docObj = doctors.find((d) => d.id === s.doctorId);
          const effectiveDeptId = s.departmentId || docObj?.specialtyId || '';
          if (effectiveDeptId !== schDeptFilter) return false;
        }
        const computedStatus =
          s.status || (s.currentPatients >= s.maxPatients ? 'Đã đầy' : 'Đang mở');
        if (schStatusFilter && computedStatus !== schStatusFilter) return false;

        if (!schSearch.trim()) return true;
        const q = schSearch.toLowerCase();
        return (
          s.doctorName.toLowerCase().includes(q) ||
          (s.room && s.room.toLowerCase().includes(q)) ||
          (s.departmentName && s.departmentName.toLowerCase().includes(q)) ||
          (s.note && s.note.toLowerCase().includes(q))
        );
      });
  }, [schedules, doctors, schDateFilter, schDeptFilter, schStatusFilter, schSearch]);

  const getDoctorRoom = (doctorId: string, doctorName: string) => {
    const doc = doctors.find((d) => d.id === doctorId || d.name === doctorName);
    return doc?.room || '';
  };

  const getStatusBadge = (status: Booking['status']) => {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] bg-amber-50 text-amber-800 font-bold border border-amber-200 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
            <span>Chờ duyệt</span>
          </span>
        );
      case 'Confirmed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] bg-indigo-50 text-indigo-800 font-bold border border-indigo-200 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
            <span>Đã xác nhận</span>
          </span>
        );
      case 'Checked-In':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] bg-sky-50 text-sky-800 font-bold border border-sky-200 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
            <span>Đã Check-In</span>
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span>Hoàn thành</span>
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] bg-rose-50 text-rose-700 font-bold border border-rose-200 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
            <span>Đã hủy</span>
          </span>
        );
      default:
        return null;
    }
  };

  const getScheduleStatusStyle = (status: string) => {
    switch (status) {
      case 'Đang mở':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Đã đầy':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Tạm hoãn':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Hoàn thành':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const handleApprove = (id: string) => {
    const target = bookings.find((item) => item.id === id);
    openConfirm(
      'Xác nhận duyệt lịch hẹn',
      `Bạn có chắc chắn muốn duyệt & xác nhận lịch hẹn${target ? ` của bệnh nhân "${target.patientName}"` : ''} (Mã phiếu: ${id}) không?`,
      async () => {
        try {
          await updateBookingStatus(id, 'Confirmed');
          notify(`Đã duyệt & xác nhận lịch hẹn cho mã phiếu: ${id}`, 'success');
        } catch (err: any) {
          notify(err?.message || 'Không thể duyệt lịch hẹn. Vui lòng thử lại.', 'error');
        }
      },
      'primary'
    );
  };

  const handleConfirmCancelAppointment = async () => {
    if (!cancelTargetId || isCancelling) return;
    const targetId = cancelTargetId;
    setIsCancelling(true);
    try {
      await updateBookingStatus(targetId, 'Cancelled');
      notify(`Đã hủy lịch khám mã ${targetId}.`, 'info');
    } catch (err: any) {
      notify(err?.message || 'Không thể hủy lịch khám. Vui lòng thử lại.', 'error');
    } finally {
      setIsCancelling(false);
      setCancelTargetId(null);
    }
  };

  const handleCheckInAndIssueTicket = (b: Booking) => {
    openConfirm(
      'Xác nhận Check-In & cấp STT',
      `Bạn có chắc chắn muốn thực hiện Check-In và cấp số thứ tự khám cho bệnh nhân "${b.patientName}" (${b.id}) không?`,
      async () => {
        try {
          const updated = await checkInPatient(b.id, b);
          setPrintingTicket(updated);
          notify(`Đã Check-In & cấp STT ${updated.queueNumber} cho ${b.patientName}.`, 'success');
        } catch (err: any) {
          notify(err?.message || 'Không thể thực hiện Check-In. Vui lòng thử lại.', 'error');
        }
      },
      'primary'
    );
  };

  // Open Walk-In Modal (optionally prefilled from a schedule row or searched patient)
  const openWalkInModal = (presetSchedule?: Schedule, presetPatient?: PatientPresetData) => {
    const defaultDeptId = presetSchedule?.departmentId || departments[0]?.id || 'noi-tong-hop';
    const matchingDocs = doctors.filter((d) => d.specialtyId === defaultDeptId);
    const defaultDocId = presetSchedule?.doctorId || matchingDocs[0]?.id || doctors[0]?.id || '';
    const parsedPhone = parseInternationalPhone(presetPatient?.patientPhone || '');

    setWalkInPatientName(presetPatient?.patientName || '');
    setWalkInIsForeign(parsedPhone.isForeign);
    if (parsedPhone.isForeign) {
      const inPreset = COUNTRY_DIAL_CODES.some((c) => c.code === parsedPhone.dialCode);
      setWalkInDialCode(inPreset ? parsedPhone.dialCode : 'custom');
      setWalkInCustomDialCode(inPreset ? '+' : parsedPhone.dialCode);
    } else {
      setWalkInDialCode('+82');
      setWalkInCustomDialCode('+');
    }
    setWalkInPhone(parsedPhone.localNumber);
    setWalkInEmail(presetPatient?.patientEmail || '');
    setWalkInDob(presetPatient?.dob || '1990-01-01');
    setWalkInGender(presetPatient?.gender || 'Nam');
    setWalkInCccd(presetPatient?.cccd || '');
    setWalkInInsurance(presetPatient?.insuranceCode || '');
    setWalkInDeptId(defaultDeptId);
    setWalkInDoctorId(defaultDocId);
    setWalkInScheduleId(presetSchedule?.id || '');
    const nowTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    setWalkInDate(presetSchedule?.date || new Date().toISOString().split('T')[0]);
    setWalkInTime(
      presetSchedule?.timeSlot ? presetSchedule.timeSlot.split('-')[0].trim() : nowTime
    );
    setWalkInReason('');
    setWalkInActionMode('checkin');
    setShowWalkInModal(true);
  };

  const handleSubmitWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingWalkIn) return;

    if (!walkInPatientName.trim()) {
      notify('Vui lòng nhập đầy đủ Họ tên bệnh nhân!', 'error');
      return;
    }
    const activeWalkInDial = walkInDialCode === 'custom' ? walkInCustomDialCode : walkInDialCode;
    const fullWalkInPhone = walkInIsForeign
      ? formatInternationalPhone(activeWalkInDial, walkInPhone)
      : walkInPhone.trim();
    const phoneErr = validatePhone(fullWalkInPhone, walkInIsForeign);
    if (phoneErr) {
      notify(phoneErr, 'error');
      return;
    }
    const cccdErr = validateCccd(walkInCccd, false, walkInIsForeign);
    if (cccdErr) {
      notify(cccdErr, 'error');
      return;
    }
    const bhytErr = validateBhyt(walkInInsurance, false);
    if (bhytErr) {
      notify(bhytErr, 'error');
      return;
    }

    const deptObj = departments.find((d) => d.id === walkInDeptId);
    const docObj = doctors.find((d) => d.id === walkInDoctorId);
    if (!deptObj) {
      notify('Vui lòng chọn chuyên khoa khám!', 'error');
      return;
    }

    openConfirm(
      'Xác nhận tạo phiếu khám tại quầy',
      `Bạn có chắc chắn muốn đăng ký phiếu khám cho bệnh nhân "${walkInPatientName.trim()}" tại ${deptObj.name} (${walkInTime} · ${walkInDate}) không?`,
      async () => {
        setIsSavingWalkIn(true);
        try {
          const created = addBooking({
            patientName: walkInPatientName.trim(),
            patientPhone: fullWalkInPhone,
            patientEmail: walkInEmail.trim() || 'tiepdon@bvthuynguyen.vn',
            dob: walkInDob || '1990-01-01',
            gender: walkInGender,
            cccd: walkInCccd.trim() || undefined,
            insuranceCode: walkInInsurance.trim() || undefined,
            departmentId: deptObj.id,
            departmentName: deptObj.name,
            doctorId: docObj?.id || '',
            doctorName: docObj?.name || 'Bác sĩ trực chuyên khoa',
            appointmentDate: walkInDate,
            appointmentTime: walkInTime,
            reason: walkInReason.trim() || 'Đăng ký khám trực tiếp tại quầy Lễ tân',
            paymentAmount: 0,
            scheduleId: walkInScheduleId || undefined,
          });

          if (walkInActionMode === 'confirm') {
            await updateBookingStatus(created.id, 'Confirmed');
            notify(
              `Đã tạo & xác nhận phiếu khám ${created.id} cho bệnh nhân ${created.patientName}.`,
              'success'
            );
          } else if (walkInActionMode === 'checkin') {
            const checkedIn = await checkInPatient(created.id, created);
            setPrintingTicket(checkedIn);
            notify(
              `Đã đăng ký & Check-In STT ${checkedIn.queueNumber} cho ${created.patientName}.`,
              'success'
            );
          } else {
            notify(`Đã tạo phiếu khám ${created.id} (Chờ duyệt).`, 'success');
          }

          setShowWalkInModal(false);
        } catch (err: any) {
          notify(err?.message || 'Không thể tạo phiếu khám. Vui lòng thử lại.', 'error');
        } finally {
          setIsSavingWalkIn(false);
        }
      },
      'primary'
    );
  };

  // Open Edit Booking Modal
  const openEditBookingModal = (b: Booking) => {
    setEditingBooking(b);
    setEditPatientName(b.patientName);
    setEditPhone(b.patientPhone);
    setEditEmail(b.patientEmail || '');
    setEditDob(b.dob);
    setEditGender(b.gender);
    setEditCccd(b.cccd || '');
    setEditInsurance(b.insuranceCode || '');
    setEditDeptId(b.departmentId);
    setEditDoctorId(b.doctorId || '');
    setEditDate(b.appointmentDate);
    setEditTime(b.appointmentTime);
    setEditReason(b.reason || '');
    setEditStatus(b.status);
  };

  const handleSaveEditBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking || isSavingEdit) return;
    if (!editPatientName.trim()) {
      notify('Họ tên bệnh nhân không được để trống.', 'error');
      return;
    }
    const phoneErr = validatePhoneFlexible(editPhone);
    if (phoneErr) {
      notify(phoneErr, 'error');
      return;
    }
    const cccdErr = validateIdentityFlexible(editCccd, false);
    if (cccdErr) {
      notify(cccdErr, 'error');
      return;
    }
    const bhytErr = validateBhyt(editInsurance, false);
    if (bhytErr) {
      notify(bhytErr, 'error');
      return;
    }

    const targetBooking = editingBooking;
    const deptObj = departments.find((d) => d.id === editDeptId);
    const docObj = doctors.find((d) => d.id === editDoctorId);

    openConfirm(
      'Xác nhận sửa phiếu khám',
      `Bạn có chắc chắn muốn lưu các thay đổi cho phiếu khám "${targetBooking.id}" của bệnh nhân "${editPatientName.trim()}" không?`,
      async () => {
        setIsSavingEdit(true);
        try {
          await updateBooking(targetBooking.id, {
            patientName: editPatientName.trim(),
            patientPhone: editPhone.trim(),
            patientEmail: editEmail.trim() || targetBooking.patientEmail || '',
            dob: editDob,
            gender: editGender,
            cccd: editCccd.trim(),
            insuranceCode: editInsurance.trim(),
            departmentId: deptObj?.id || editDeptId,
            departmentName: deptObj?.name || targetBooking.departmentName,
            doctorId: docObj?.id || editDoctorId,
            doctorName: docObj?.name || targetBooking.doctorName,
            appointmentDate: editDate,
            appointmentTime: editTime,
            reason: editReason.trim(),
            status: editStatus,
          });
          notify(`Đã cập nhật thông tin phiếu khám ${targetBooking.id}!`, 'success');
          setEditingBooking(null);
        } catch (err) {
          console.error(err);
          notify('Không thể lưu thay đổi phiếu khám. Vui lòng thử lại.', 'error');
        } finally {
          setIsSavingEdit(false);
        }
      },
      'primary'
    );
  };

  const walkInDeptDoctors = doctors.filter((d) => d.specialtyId === walkInDeptId);
  const walkInMatchingSchedules = schedules.filter((s) => {
    const docObj = doctors.find((d) => d.id === s.doctorId);
    const deptMatch = (s.departmentId || docObj?.specialtyId) === walkInDeptId;
    const isOpen = (s.status || 'Đang mở') === 'Đang mở' && s.currentPatients < s.maxPatients;
    return deptMatch && isOpen;
  });

  const editDeptDoctors = doctors.filter((d) => d.specialtyId === editDeptId);

  return (
    <div className="space-y-6 text-left">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-slate-900 p-6 md:p-7 rounded-3xl text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase bg-white/15 px-3 py-1 rounded-lg text-teal-100 tracking-wider">
            Quầy Lễ Tân · Tiếp Nhận &amp; Điều Phối Lịch Khám
          </span>
          <h2 className="text-xl md:text-2xl font-extrabold tracking-tight">
            Xin chào Lễ tân, {currentUser?.fullName}
          </h2>
          <p className="text-xs text-teal-100/90 leading-relaxed max-w-2xl">
            Tiếp nhận bệnh nhân đến khám trực tiếp không cần tài khoản, duyệt &amp; điều phối lịch hẹn, chỉnh sửa &amp; in phiếu đăng ký khám và theo dõi lịch trực bác sĩ theo thời gian thực.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="bg-white/10 border border-white/15 px-4 py-3 rounded-2xl text-center min-w-[105px]">
            <span className="text-[10px] uppercase font-bold text-teal-200 block">Chờ duyệt</span>
            <strong className="text-xl font-extrabold mt-0.5 block">{pendingCount}</strong>
          </div>
          <div className="bg-white/10 border border-white/15 px-4 py-3 rounded-2xl text-center min-w-[105px]">
            <span className="text-[10px] uppercase font-bold text-teal-200 block">Đã Check-In</span>
            <strong className="text-xl font-extrabold mt-0.5 block">{checkedInCount}</strong>
          </div>
          <button
            id="receptionist-open-walkin-btn"
            type="button"
            onClick={() => openWalkInModal()}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-md transition-colors cursor-pointer"
          >
            <UserPlus size={16} />
            <span>Đăng ký khám cho bệnh nhân</span>
          </button>
        </div>
      </div>

      {/* Top Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('bookings')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'bookings'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ClipboardList size={15} />
            <span>Quản lý Phiếu khám</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                activeSection === 'bookings'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {bookings.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('schedules')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'schedules'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <CalendarClock size={15} />
            <span>Lịch trực &amp; Ca khám</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                activeSection === 'schedules'
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {openSchedulesCount} ca mở
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('patients')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'patients'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <UserSearch size={15} />
            <span>Tìm kiếm Bệnh nhân</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('profile')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'profile'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <UserCog size={15} />
            <span>Thông tin cá nhân</span>
          </button>
        </div>

        <span className="text-[11px] text-slate-500 px-3 hidden md:inline">
          Lưu ý: Chỉ Lễ tân &amp; Quản trị viên có quyền chỉnh sửa và in phiếu khám bản cứng.
        </span>
      </div>

      {/* SECTION 1: BOOKINGS & RECEPTION */}
      {activeSection === 'bookings' && (
        <div className="bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          {/* Search + Filters */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="relative w-full xl:max-w-sm">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                size={15}
              />
              <input
                type="text"
                placeholder="Tìm tên BN, SĐT, mã phiếu, CCCD, BHYT..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: `Tất cả (${bookings.length})` },
                { id: 'pending', label: `Chờ duyệt (${pendingCount})` },
                { id: 'confirmed', label: `Đã xác nhận (${confirmedCount})` },
                { id: 'checked-in', label: `Đã Check-In (${checkedInCount})` },
                { id: 'completed', label: `Hoàn thành (${completedCount})` },
                { id: 'cancelled', label: `Đã hủy (${cancelledCount})` },
              ].map((t) => (
                <button
                  key={t.id}
                  id={`tab-receptionist-${t.id}`}
                  type="button"
                  onClick={() => setActiveExamTab(t.id as BookingFilterTab)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === t.id
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Bookings Table */}
          <div className="border border-slate-200 rounded-xl overflow-x-auto overflow-y-auto max-h-[540px] custom-scrollbar-panel">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase border-b border-slate-200 sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
                <tr>
                  <th className="py-3 px-3">Mã phiếu</th>
                  <th className="py-3 px-3">Bệnh nhân</th>
                  <th className="py-3 px-3">Thông tin hẹn &amp; Chuyên khoa</th>
                  <th className="py-3 px-3">Trạng thái</th>
                  <th className="py-3 px-3 text-right">Nghiệp vụ lễ tân</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-slate-400 italic">
                      Không ghi nhận phiếu đăng ký khám phù hợp với điều kiện lọc.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => {
                    const roomName = getDoctorRoom(b.doctorId, b.doctorName);
                    const canEditSlip = b.status !== 'Completed' && b.status !== 'Cancelled';
                    const canPrintSlip =
                      b.status === 'Confirmed' ||
                      b.status === 'Checked-In' ||
                      b.status === 'Completed';

                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Code + STT */}
                        <td className="py-3 px-3 align-top">
                          <span className="font-mono font-bold text-slate-800 block">{b.id}</span>
                          {b.queueNumber && (
                            <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-mono text-[10px] font-bold">
                              STT: {b.queueNumber}
                            </span>
                          )}
                        </td>

                        {/* Patient */}
                        <td className="py-3 px-3 align-top">
                          <div className="space-y-1">
                            <strong className="block text-slate-900 text-sm font-bold">
                              {b.patientName}
                            </strong>
                            <p className="font-mono text-slate-600 text-[11px]">
                              SĐT: {b.patientPhone} · {b.gender} ({b.dob})
                            </p>
                            {(b.cccd || b.insuranceCode) && (
                              <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                                {b.cccd && (
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                    CCCD: {b.cccd}
                                  </span>
                                )}
                                {b.insuranceCode && (
                                  <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                                    BHYT: {b.insuranceCode}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Appointment Info */}
                        <td className="py-3 px-3 align-top">
                          <div className="space-y-1 max-w-[220px]">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-100 font-bold text-[11px]">
                              {b.departmentName}
                            </span>
                            <p className="font-mono text-[11px] font-semibold text-slate-800">
                              {b.appointmentTime} · {b.appointmentDate}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {b.doctorName}
                              {roomName ? ` · ${roomName}` : ''}
                            </p>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3 px-3 align-top">
                          {getStatusBadge(b.status)}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3 align-top">
                          <div className="flex justify-end items-center gap-1.5 flex-wrap max-w-[260px] ml-auto">
                            {b.status === 'Pending' && (
                              <button
                                type="button"
                                onClick={() => handleApprove(b.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer whitespace-nowrap shadow-xs"
                              >
                                <Check size={12} />
                                <span>Duyệt</span>
                              </button>
                            )}

                            {b.status === 'Confirmed' && (
                              <button
                                type="button"
                                onClick={() => handleCheckInAndIssueTicket(b)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] cursor-pointer whitespace-nowrap shadow-xs"
                              >
                                <UserCheck size={12} />
                                <span>Check-In</span>
                              </button>
                            )}

                            {canEditSlip && (
                              <button
                                type="button"
                                onClick={() => openEditBookingModal(b)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                                title="Sửa thông tin phiếu khám"
                              >
                                <Edit3 size={12} />
                                <span>Sửa phiếu</span>
                              </button>
                            )}

                            {canPrintSlip && (
                              <button
                                type="button"
                                onClick={() => setPrintingTicket(b)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                                title="In phiếu khám bản cứng"
                              >
                                <Printer size={12} />
                                <span>In phiếu</span>
                              </button>
                            )}

                            {(b.status === 'Pending' || b.status === 'Confirmed') && (
                              <button
                                type="button"
                                onClick={() => setCancelTargetId(b.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                                title="Hủy lịch khám"
                              >
                                <X size={12} />
                                <span>Hủy</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 2: DOCTOR DUTY SCHEDULES (VIEWABLE BY RECEPTIONIST) */}
      {activeSection === 'schedules' && (
        <div className="bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <CalendarClock size={18} className="text-teal-600" />
                <span>Lịch trực &amp; Ca khám ({filteredSchedules.length})</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tra cứu lịch trực bác sĩ, tình trạng làm việc, phòng khám và số lượt tiếp nhận còn trống để điều phối bệnh nhân chính xác.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Tìm bác sĩ, phòng khám..."
                  value={schSearch}
                  onChange={(e) => setSchSearch(e.target.value)}
                  className="pl-8 pr-3 py-2 border border-slate-200 bg-slate-50 focus:bg-white rounded-xl text-xs w-48 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <input
                type="date"
                value={schDateFilter}
                onChange={(e) => setSchDateFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700"
              />

              <select
                value={schDeptFilter}
                onChange={(e) => setSchDeptFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700 font-medium"
              >
                <option value="">Tất cả chuyên khoa</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>

              <select
                value={schStatusFilter}
                onChange={(e) => setSchStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700 font-medium"
              >
                <option value="">Tất cả trạng thái ca</option>
                <option value="Đang mở">Đang mở</option>
                <option value="Đã đầy">Đã đầy</option>
                <option value="Tạm hoãn">Tạm hoãn</option>
                <option value="Hoàn thành">Hoàn thành</option>
              </select>

              {(schSearch || schDateFilter || schDeptFilter || schStatusFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSchSearch('');
                    setSchDateFilter('');
                    setSchDeptFilter('');
                    setSchStatusFilter('');
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Xóa lọc
                </button>
              )}

              {onViewFullSchedulesTable && (
                <button
                  type="button"
                  onClick={onViewFullSchedulesTable}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold cursor-pointer"
                  title="Mở trang mới xem toàn bộ bảng lịch trực"
                >
                  <Maximize2 size={13} />
                  <span>Xem chi tiết cả bảng</span>
                </button>
              )}
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-x-auto overflow-y-auto max-h-[540px] custom-scrollbar-panel">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase border-b border-slate-200 sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
                <tr>
                  <th className="py-3 px-3">Ngày trực &amp; Ca</th>
                  <th className="py-3 px-2.5">Khung giờ</th>
                  <th className="py-3 px-2.5">Bác sĩ trực</th>
                  <th className="py-3 px-2.5">Chuyên khoa &amp; Phòng khám</th>
                  <th className="py-3 px-2.5">Số lượt đặt</th>
                  <th className="py-3 px-2.5">Trạng thái ca</th>
                  <th className="py-3 px-3 text-right">Điều phối nhanh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredSchedules.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 italic">
                      Không tìm thấy lịch trực bác sĩ phù hợp với bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (
                  filteredSchedules.map((s) => {
                    const docObj = doctors.find((d) => d.id === s.doctorId);
                    const deptObj = departments.find(
                      (dept) => dept.id === (s.departmentId || docObj?.specialtyId)
                    );
                    const computedStatus =
                      s.status || (s.currentPatients >= s.maxPatients ? 'Đã đầy' : 'Đang mở');
                    const isAvailable =
                      computedStatus === 'Đang mở' && s.currentPatients < s.maxPatients;
                    const ratio = Math.min(
                      100,
                      Math.round((s.currentPatients / Math.max(1, s.maxPatients)) * 100)
                    );

                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-slate-900 block">
                            {s.date}
                          </span>
                          <span className="text-[11px] text-teal-700 font-semibold">
                            {s.shiftType || 'Ca hành chính'}
                          </span>
                        </td>
                        <td className="py-3 px-2.5 font-mono font-bold text-slate-800">
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-800">
                            <Clock size={12} className="text-teal-600 shrink-0" />
                            <span>{s.timeSlot}</span>
                          </span>
                        </td>
                        <td className="py-3 px-2.5">
                          <strong className="block text-slate-900 font-bold">{s.doctorName}</strong>
                          <span className="text-[11px] text-slate-500">
                            {docObj?.workStatus || 'Đang làm việc'}
                          </span>
                        </td>
                        <td className="py-3 px-2.5">
                          <span className="font-semibold text-teal-700 block">
                            {s.departmentName || deptObj?.name || 'Khoa Khám Bệnh'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 font-mono mt-0.5">
                            <DoorOpen size={11} className="text-slate-400 shrink-0" />
                            <span>{s.room || docObj?.room || 'Phòng khám'}</span>
                          </span>
                        </td>
                        <td className="py-3 px-2.5">
                          <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                            <span className="font-bold text-slate-800">
                              {s.currentPatients}/{s.maxPatients} BN
                            </span>
                            <span className="text-slate-400">{ratio}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                ratio >= 100
                                  ? 'bg-rose-500'
                                  : ratio >= 70
                                  ? 'bg-amber-500'
                                  : 'bg-teal-600'
                              }`}
                              style={{ width: `${ratio}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-2.5">
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded-lg border text-[11px] font-bold ${getScheduleStatusStyle(
                              computedStatus
                            )}`}
                          >
                            {computedStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex flex-col items-end gap-1.5">
                            {onViewScheduleDetail && (
                              <button
                                type="button"
                                onClick={() => onViewScheduleDetail(s.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 hover:border-teal-200 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                                title="Mở trang chi tiết ca trực"
                              >
                                <Eye size={12} />
                                <span>Xem chi tiết</span>
                              </button>
                            )}
                            {isAvailable ? (
                              <button
                                type="button"
                                onClick={() => openWalkInModal(s)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] cursor-pointer whitespace-nowrap"
                              >
                                <UserPlus size={12} />
                                <span>Đăng ký vào ca</span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic whitespace-nowrap">
                                Không nhận thêm
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: PATIENT SEARCH */}
      {activeSection === 'patients' && (
        <PatientSearchPanel
          title="Tra Cứu Tổng Quát Bệnh Nhân"
          subtitle="Xem thông tin tổng quát của từng bệnh nhân (họ tên, SĐT, CCCD, BHYT, số lần khám và lịch sử các lượt khám) hoặc tạo nhanh phiếu khám mới."
          onCreateBookingForPatient={(patient) => openWalkInModal(undefined, patient)}
          onPrintSlip={(booking) => setPrintingTicket(booking)}
        />
      )}

      {/* SECTION 4: RECEPTIONIST PERSONAL PROFILE */}
      {activeSection === 'profile' && (
        <PersonalProfilePanel
          title="Quản Lý Thông Tin Cá Nhân Lễ Tân"
          subtitle="Cập nhật số điện thoại, ngày sinh, giới tính, CCCD/Hộ chiếu, địa chỉ và đổi mật khẩu tài khoản lễ tân."
        />
      )}

      {/* WALK-IN PATIENT REGISTRATION MODAL (No Patient Login Required) */}
      {showWalkInModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-100 text-teal-700">
                  <UserPlus size={18} />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    Đăng ký khám trực tiếp cho bệnh nhân
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Bệnh nhân không cần đăng nhập hoặc tạo tài khoản web.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWalkInModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitWalkIn}
              className="p-6 overflow-y-auto custom-scrollbar-panel space-y-4 text-xs"
            >
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-700">
                  <Globe size={15} className="text-teal-600" />
                  <span className="font-bold">Đối tượng bệnh nhân:</span>
                </div>
                <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setWalkInIsForeign(false);
                      setWalkInPhone((prev) => sanitizePhoneInput(prev));
                      setWalkInCccd((prev) => sanitizeCccdInput(prev));
                    }}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                      !walkInIsForeign
                        ? 'bg-teal-600 text-white'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Việt Nam (+84)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWalkInIsForeign(true);
                      setWalkInPhone((prev) => sanitizeForeignLocalPhoneInput(prev));
                    }}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                      walkInIsForeign
                        ? 'bg-teal-600 text-white'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Nước ngoài (+...)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Họ và tên bệnh nhân *</label>
                  <input
                    type="text"
                    required
                    placeholder={walkInIsForeign ? 'VD: Kim Min Jun / John Smith' : 'VD: Nguyễn Văn An'}
                    value={walkInPatientName}
                    onChange={(e) => setWalkInPatientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">
                    Số điện thoại liên hệ * {walkInIsForeign && '(Có đầu số quốc gia)'}
                  </label>
                  {walkInIsForeign ? (
                    <div className="flex gap-1.5">
                      <select
                        value={walkInDialCode}
                        onChange={(e) => setWalkInDialCode(e.target.value)}
                        className="w-[140px] shrink-0 px-2.5 py-2.5 border border-slate-200 rounded-xl bg-white font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        {COUNTRY_DIAL_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                        <option value="custom">Khác (+...)</option>
                      </select>
                      {walkInDialCode === 'custom' && (
                        <input
                          type="text"
                          value={walkInCustomDialCode}
                          onChange={(e) => setWalkInCustomDialCode(sanitizeDialCodeInput(e.target.value))}
                          placeholder="+60"
                          maxLength={5}
                          className="w-20 shrink-0 px-2.5 py-2.5 border border-slate-200 rounded-xl font-mono text-center focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      )}
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={12}
                        required
                        placeholder="1012345678"
                        value={walkInPhone}
                        onChange={(e) => setWalkInPhone(sanitizeForeignLocalPhoneInput(e.target.value))}
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  ) : (
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      placeholder="VD: 0912345678"
                      value={walkInPhone}
                      onChange={(e) => setWalkInPhone(sanitizePhoneInput(e.target.value))}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  )}
                  <p className="text-[10px] text-slate-400">
                    {walkInIsForeign ? FOREIGN_PHONE_HINT : PHONE_HINT}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Ngày sinh *</label>
                  <input
                    type="date"
                    required
                    value={walkInDob}
                    onChange={(e) => setWalkInDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Giới tính *</label>
                  <select
                    value={walkInGender}
                    onChange={(e) => setWalkInGender(e.target.value as 'Nam' | 'Nữ' | 'Khác')}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Email (nếu có)</label>
                  <input
                    type="email"
                    placeholder="patient@gmail.com"
                    value={walkInEmail}
                    onChange={(e) => setWalkInEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">
                    {walkInIsForeign ? 'Số Hộ chiếu (Passport)' : 'Số CCCD'}
                  </label>
                  <input
                    type="text"
                    inputMode={walkInIsForeign ? 'text' : 'numeric'}
                    maxLength={walkInIsForeign ? 15 : 12}
                    placeholder={walkInIsForeign ? 'VD: M12345678' : 'VD: 031088012345'}
                    value={walkInCccd}
                    onChange={(e) =>
                      setWalkInCccd(
                        walkInIsForeign
                          ? sanitizePassportInput(e.target.value)
                          : sanitizeCccdInput(e.target.value)
                      )
                    }
                    className={`w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                      walkInIsForeign ? 'uppercase' : ''
                    }`}
                  />
                  <p className="text-[10px] text-slate-400">
                    {walkInIsForeign ? PASSPORT_HINT : CCCD_HINT}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Mã thẻ BHYT</label>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="VD: GD4797912345678"
                    value={walkInInsurance}
                    onChange={(e) => setWalkInInsurance(sanitizeBhytInput(e.target.value))}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <p className="text-[10px] text-slate-400">{BHYT_HINT}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Chuyên khoa khám *</label>
                  <select
                    value={walkInDeptId}
                    onChange={(e) => {
                      const nextDeptId = e.target.value;
                      setWalkInDeptId(nextDeptId);
                      const firstDoc = doctors.find((d) => d.specialtyId === nextDeptId);
                      setWalkInDoctorId(firstDoc?.id || '');
                      setWalkInScheduleId('');
                    }}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold text-teal-800"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Bác sĩ phụ trách *</label>
                  <select
                    value={walkInDoctorId}
                    onChange={(e) => setWalkInDoctorId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    {walkInDeptDoctors.length === 0 ? (
                      <option value="">Bác sĩ trực khoa</option>
                    ) : (
                      walkInDeptDoctors.map((doc) => (
                        <option key={doc.id} value={doc.id}>
                          {doc.name} {doc.room ? `(${doc.room})` : ''} - {doc.workStatus || 'Đang làm việc'}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              {walkInMatchingSchedules.length > 0 && (
                <div className="space-y-1.5 bg-teal-50/60 border border-teal-100 p-3.5 rounded-xl">
                  <label className="font-bold text-teal-800 block text-[11px]">
                    Chọn nhanh theo ca trực đang mở (tùy chọn)
                  </label>
                  <select
                    value={walkInScheduleId}
                    onChange={(e) => {
                      const schId = e.target.value;
                      setWalkInScheduleId(schId);
                      const found = schedules.find((s) => s.id === schId);
                      if (found) {
                        setWalkInDoctorId(found.doctorId);
                        setWalkInDate(found.date);
                        setWalkInTime(found.timeSlot.split('-')[0].trim());
                      }
                    }}
                    className="w-full px-3 py-2 border border-teal-200 rounded-xl bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="">-- Tự nhập ngày/giờ khám --</option>
                    {walkInMatchingSchedules.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.date} · {s.timeSlot} | {s.doctorName} ({s.room || 'Phòng khám'}) · Còn{' '}
                        {s.maxPatients - s.currentPatients} chỗ
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Ngày khám *</label>
                  <input
                    type="date"
                    required
                    value={walkInDate}
                    onChange={(e) => setWalkInDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Giờ khám *</label>
                  <input
                    type="text"
                    required
                    list="reception-time-presets"
                    value={walkInTime}
                    onChange={(e) => setWalkInTime(e.target.value)}
                    placeholder="VD: 08:30"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <datalist id="reception-time-presets">
                    {TIME_SLOT_PRESETS.map((slot) => (
                      <option key={slot} value={slot.split('-')[0].trim()} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Lý do khám / Triệu chứng</label>
                <textarea
                  rows={2}
                  placeholder="Mô tả triệu chứng hoặc yêu cầu khám của bệnh nhân..."
                  value={walkInReason}
                  onChange={(e) => setWalkInReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="font-bold text-slate-700 block">Xử lý ngay sau khi lưu</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'checkin', label: 'Check-In & In phiếu ngay' },
                    { id: 'confirm', label: 'Xác nhận lịch hẹn' },
                    { id: 'pending', label: 'Lưu trạng thái Chờ duyệt' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setWalkInActionMode(mode.id as any)}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        walkInActionMode === mode.id
                          ? 'bg-teal-50 border-teal-500 text-teal-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isSavingWalkIn}
                  onClick={() => setShowWalkInModal(false)}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSavingWalkIn}
                  className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <UserPlus size={14} />
                  <span>{isSavingWalkIn ? 'Đang tạo phiếu...' : 'Tạo phiếu khám'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT BOOKING SLIP MODAL (RECEPTIONIST) */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-100 text-teal-700">
                  <Edit3 size={18} />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    Chỉnh sửa phiếu khám · <span className="font-mono text-teal-700">{editingBooking.id}</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Cập nhật thông tin hành chính, khoa phòng, bác sĩ và khung giờ khám.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSaveEditBooking}
              className="p-6 overflow-y-auto custom-scrollbar-panel space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Họ và tên bệnh nhân *</label>
                  <input
                    type="text"
                    required
                    value={editPatientName}
                    onChange={(e) => setEditPatientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Số điện thoại *</label>
                  <input
                    type="tel"
                    maxLength={16}
                    required
                    placeholder="VD: 0912345678 hoặc +821012345678"
                    value={editPhone}
                    onChange={(e) => setEditPhone(sanitizeFlexiblePhoneInput(e.target.value))}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <p className="text-[10px] text-slate-400">
                    SĐT Việt Nam (10 số) hoặc Quốc tế có dấu + đầu số (VD: +821012345678)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Ngày sinh *</label>
                  <input
                    type="date"
                    required
                    value={editDob}
                    onChange={(e) => setEditDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Giới tính *</label>
                  <select
                    value={editGender}
                    onChange={(e) => setEditGender(e.target.value as 'Nam' | 'Nữ' | 'Khác')}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Email</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Số CCCD / Hộ chiếu</label>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="VD: 031088012345 hoặc M12345678"
                    value={editCccd}
                    onChange={(e) => setEditCccd(sanitizeFlexibleIdentityInput(e.target.value))}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <p className="text-[10px] text-slate-400">
                    CCCD 12 chữ số hoặc Hộ chiếu 6–15 ký tự chữ/số
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Mã BHYT</label>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="VD: GD4797912345678"
                    value={editInsurance}
                    onChange={(e) => setEditInsurance(sanitizeBhytInput(e.target.value))}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <p className="text-[10px] text-slate-400">{BHYT_HINT}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Chuyên khoa *</label>
                  <select
                    value={editDeptId}
                    onChange={(e) => {
                      const nextDept = e.target.value;
                      setEditDeptId(nextDept);
                      const firstDoc = doctors.find((d) => d.specialtyId === nextDept);
                      setEditDoctorId(firstDoc?.id || '');
                    }}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold text-teal-800"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Bác sĩ khám *</label>
                  <select
                    value={editDoctorId}
                    onChange={(e) => setEditDoctorId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    {editDeptDoctors.length === 0 ? (
                      <option value={editDoctorId}>{editingBooking.doctorName}</option>
                    ) : (
                      editDeptDoctors.map((doc) => (
                        <option key={doc.id} value={doc.id}>
                          {doc.name} {doc.room ? `(${doc.room})` : ''}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Ngày khám *</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Giờ khám *</label>
                  <input
                    type="text"
                    required
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Trạng thái phiếu</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as Booking['status'])}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
                  >
                    <option value="Pending">Chờ duyệt</option>
                    <option value="Confirmed">Đã xác nhận</option>
                    <option value="Checked-In">Đã Check-In</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Lý do khám / Ghi chú tiếp đón</label>
                <textarea
                  rows={2}
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={() => setEditingBooking(null)}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold rounded-xl cursor-pointer"
                >
                  {isSavingEdit ? 'Đang lưu...' : 'Lưu thay đổi phiếu khám'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINT DIALOG / POPUP FOR MEDICAL TICKET */}
      {printingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl p-6 text-left space-y-4"
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-lg">
                Phiếu khám bệnh bản cứng
              </span>
              <button
                type="button"
                onClick={() => setPrintingTicket(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div
              id="receptionist-printout"
              className="border border-slate-200 p-4 rounded-xl space-y-3 font-sans bg-slate-50/40"
            >
              <div className="text-center space-y-0.5 border-b border-dashed border-slate-200 pb-2.5">
                <h4 className="text-[11px] font-bold uppercase text-slate-500">Sở Y Tế Hải Phòng</h4>
                <h3 className="text-sm font-black uppercase text-teal-800 tracking-tight">
                  BV ĐA KHOA THỦY NGUYÊN
                </h3>
                <span className="text-[10px] text-slate-400 block font-mono">
                  Mã phiếu: {printingTicket.id} · {new Date().toLocaleTimeString('vi-VN')}
                </span>
              </div>

              <div className="text-center py-3.5 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                  Số thứ tự lâm sàng
                </span>
                <strong className="text-3xl font-mono text-teal-700 tracking-wider block">
                  {printingTicket.queueNumber || 'QT-01'}
                </strong>
                <span className="text-[11px] text-teal-700 font-extrabold uppercase block">
                  {printingTicket.departmentName}
                </span>
              </div>

              <div className="space-y-1.5 text-slate-700 text-xs">
                <p>
                  <strong>Bệnh nhân:</strong> {printingTicket.patientName}
                </p>
                <p>
                  <strong>Ngày sinh:</strong> {printingTicket.dob} ·{' '}
                  <strong>Giới tính:</strong> {printingTicket.gender}
                </p>
                <p>
                  <strong>SĐT:</strong> {printingTicket.patientPhone}
                </p>
                {printingTicket.insuranceCode && (
                  <p>
                    <strong>BHYT:</strong> {printingTicket.insuranceCode}
                  </p>
                )}
                <p className="border-t border-dashed border-slate-200 pt-2 mt-2">
                  <strong>Bác sĩ khám:</strong> {printingTicket.doctorName}
                </p>
                <p>
                  <strong>Thời gian hẹn:</strong> {printingTicket.appointmentTime} ·{' '}
                  {printingTicket.appointmentDate}
                </p>
              </div>

              <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-dashed border-slate-200">
                Vui lòng giữ phiếu khi vào phòng khám!
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex justify-center items-center gap-1.5 cursor-pointer"
              >
                <Printer size={14} />
                <span>In phiếu khám</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintingTicket(null)}
                className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Non-blocking Cancel Appointment Confirmation Modal */}
      {cancelTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-sm rounded-2xl p-6 text-left space-y-4 shadow-xl">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3 text-rose-600">
              <div className="p-2 bg-rose-50 rounded-xl shrink-0">
                <AlertCircle size={18} />
              </div>
              <h4 className="font-extrabold text-sm text-slate-900">Xác nhận hủy lịch khám</h4>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Bạn có chắc chắn muốn hủy phiếu khám mã{' '}
              <strong className="font-mono text-slate-900">{cancelTargetId}</strong> này không?
            </p>
            <div className="pt-2 border-t border-slate-100 flex justify-end gap-2 text-xs">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancelTargetId(null)}
                className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold rounded-xl cursor-pointer disabled:opacity-50"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancelAppointment}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-60"
              >
                {isCancelling ? 'Đang hủy...' : 'Xác nhận hủy'}
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        tone={confirmState?.tone}
        isLoading={isConfirmLoading}
        onConfirm={handleRunConfirm}
        onCancel={() => {
          if (!isConfirmLoading) setConfirmState(null);
        }}
      />
    </div>
  );
}
