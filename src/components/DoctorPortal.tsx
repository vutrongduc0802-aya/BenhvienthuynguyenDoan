/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Users,
  Search,
  CalendarClock,
  DoorOpen,
  Clock,
  Eye,
  Maximize2,
  RotateCcw,
  Activity,
  UserCog,
  CalendarCheck,
  Phone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  Booking,
  DoctorWorkStatus,
  Schedule,
  ScheduleShiftStatus,
} from '../types';
import ConfirmDialog from './ConfirmDialog';
import PersonalProfilePanel from './PersonalProfilePanel';

export type DoctorSection = 'appointments' | 'schedules' | 'profile';

interface DoctorPortalProps {
  onViewScheduleDetail?: (scheduleId: string) => void;
  onViewFullSchedulesTable?: () => void;
}

const DOCTOR_WORK_STATUSES: DoctorWorkStatus[] = [
  'Đang làm việc',
  'Đang trống lịch',
  'Nghỉ phép',
  'Công tác',
  'Tạm nghỉ',
];

const SHIFT_STATUSES: ScheduleShiftStatus[] = ['Đang mở', 'Đã đầy', 'Tạm hoãn', 'Hoàn thành'];

function getWorkStatusBadgeStyle(status?: DoctorWorkStatus) {
  switch (status) {
    case 'Đang trống lịch':
      return 'bg-teal-50 text-teal-800 border-teal-200';
    case 'Đang làm việc':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Công tác':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'Nghỉ phép':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Tạm nghỉ':
      return 'bg-orange-50 text-orange-800 border-orange-200';
    case 'Đã nghỉ hưu':
      return 'bg-slate-100 text-slate-600 border-slate-300';
    default:
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
}

function getScheduleStatusStyle(status: string) {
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
}

export default function DoctorPortal({
  onViewScheduleDetail,
  onViewFullSchedulesTable,
}: DoctorPortalProps = {}) {
  const {
    currentUser,
    bookings,
    doctors,
    schedules,
    departments,
    updateDoctor,
    updateSchedule,
    notify,
  } = useApp();

  const [activeSection, setActiveSection] = useState<DoctorSection>('appointments');
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    tone?: 'danger' | 'primary';
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  // Schedule & assignment filters (defaults to hospital-wide overview so doctors can check other specialists e.g. X-Quang)
  const [schScope, setSchScope] = useState<'all' | 'department' | 'mine'>('all');
  const [schSearch, setSchSearch] = useState('');
  const [schDateFilter, setSchDateFilter] = useState('');
  const [schDeptFilter, setSchDeptFilter] = useState('');
  const [schStatusFilter, setSchStatusFilter] = useState('');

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

  // Match logged-in account to Doctor entity reliably
  const currentDoctorProfile = useMemo(() => {
    if (!currentUser) return undefined;
    const uname = currentUser.username.trim().toLowerCase();
    const fname = currentUser.fullName.trim().toLowerCase();
    return doctors.find(
      (d) =>
        d.id.toLowerCase() === uname ||
        (d.doctorCode && d.doctorCode.toLowerCase() === uname) ||
        d.name.trim().toLowerCase() === fname
    );
  }, [doctors, currentUser]);

  const isBookingForCurrentDoctor = (b: Booking) => {
    if (!currentUser) return false;
    const uname = currentUser.username.trim().toLowerCase();
    const fname = currentUser.fullName.trim().toLowerCase();
    if (b.doctorId) {
      if (b.doctorId.trim().toLowerCase() === uname) return true;
      if (currentDoctorProfile && b.doctorId === currentDoctorProfile.id) return true;
      return false;
    }
    if (
      b.doctorName &&
      (b.doctorName.trim().toLowerCase() === fname ||
        (currentDoctorProfile &&
          b.doctorName.trim().toLowerCase() === currentDoctorProfile.name.trim().toLowerCase()))
    ) {
      return true;
    }
    return false;
  };

  const isScheduleForCurrentDoctor = (s: Schedule) => {
    if (!currentUser) return false;
    const uname = currentUser.username.trim().toLowerCase();
    const fname = currentUser.fullName.trim().toLowerCase();
    if (s.doctorId) {
      if (s.doctorId.trim().toLowerCase() === uname) return true;
      if (currentDoctorProfile && s.doctorId === currentDoctorProfile.id) return true;
      return false;
    }
    if (
      s.doctorName &&
      (s.doctorName.trim().toLowerCase() === fname ||
        (currentDoctorProfile &&
          s.doctorName.trim().toLowerCase() === currentDoctorProfile.name.trim().toLowerCase()))
    ) {
      return true;
    }
    return false;
  };

  // 1. Patient Queues for this Doctor
  const queuePatients = bookings.filter(
    (b) => b.status === 'Checked-In' && isBookingForCurrentDoctor(b)
  );

  const pendingConfirmationPatients = bookings.filter(
    (b) => b.status === 'Confirmed' && isBookingForCurrentDoctor(b)
  );

  const pendingApprovalPatients = bookings.filter(
    (b) => b.status === 'Pending' && isBookingForCurrentDoctor(b)
  );

  const assignedActiveBookings = useMemo(
    () =>
      [...queuePatients, ...pendingConfirmationPatients, ...pendingApprovalPatients].sort((a, b) =>
        `${a.appointmentDate} ${a.appointmentTime}`.localeCompare(
          `${b.appointmentDate} ${b.appointmentTime}`
        )
      ),
    [queuePatients, pendingConfirmationPatients, pendingApprovalPatients]
  );

  // 2. Duty Schedules & Assignment Stats for Doctor
  const mySchedules = useMemo(
    () =>
      [...schedules]
        .filter(isScheduleForCurrentDoctor)
        .sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`)),
    [schedules, currentUser, currentDoctorProfile]
  );

  const effectiveDeptId = currentDoctorProfile?.specialtyId || currentUser?.specialtyId || '';

  const filteredSchedules = useMemo(() => {
    const base =
      schScope === 'mine'
        ? mySchedules
        : schScope === 'department'
        ? [...schedules]
            .filter((s) => {
              if (!effectiveDeptId) return true;
              const docObj = doctors.find((d) => d.id === s.doctorId);
              return (s.departmentId || docObj?.specialtyId) === effectiveDeptId;
            })
            .sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`))
        : [...schedules].sort((a, b) =>
            `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`)
          );

    return base.filter((s) => {
      if (schDateFilter && s.date !== schDateFilter) return false;
      if (schDeptFilter) {
        const docObj = doctors.find((d) => d.id === s.doctorId);
        if ((s.departmentId || docObj?.specialtyId) !== schDeptFilter) return false;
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
        (s.note && s.note.toLowerCase().includes(q)) ||
        (s.shiftType && s.shiftType.toLowerCase().includes(q))
      );
    });
  }, [
    schScope,
    mySchedules,
    schedules,
    doctors,
    effectiveDeptId,
    schDateFilter,
    schDeptFilter,
    schStatusFilter,
    schSearch,
  ]);

  const openHospitalSchedulesCount = useMemo(
    () =>
      schedules.filter(
        (s) => (s.status || 'Đang mở') === 'Đang mở' && s.currentPatients < s.maxPatients
      ).length,
    [schedules]
  );

  const filteredDoctorsAvailability = useMemo(() => {
    const q = schSearch.trim().toLowerCase();
    return doctors.filter((d) => {
      if (schScope === 'department' && effectiveDeptId && d.specialtyId !== effectiveDeptId) {
        return false;
      }
      if (schScope === 'mine' && currentDoctorProfile && d.id !== currentDoctorProfile.id) {
        return false;
      }
      if (schDeptFilter && d.specialtyId !== schDeptFilter) return false;
      if (q) {
        return (
          d.name.toLowerCase().includes(q) ||
          d.specialtyName.toLowerCase().includes(q) ||
          (d.room || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [doctors, schScope, effectiveDeptId, currentDoctorProfile, schDeptFilter, schSearch]);

  const scheduleSummary = useMemo(() => {
    const openCount = mySchedules.filter(
      (s) => (s.status || 'Đang mở') === 'Đang mở' && s.currentPatients < s.maxPatients
    ).length;
    const totalBooked = mySchedules.reduce((acc, s) => acc + (s.currentPatients || 0), 0);
    const totalCapacity = mySchedules.reduce((acc, s) => acc + (s.maxPatients || 0), 0);
    return {
      totalShifts: mySchedules.length,
      openCount,
      totalBooked,
      totalCapacity,
    };
  }, [mySchedules]);

  const handleChangeMyWorkStatus = (nextStatus: DoctorWorkStatus) => {
    if (!currentDoctorProfile) {
      notify('Không tìm thấy hồ sơ bác sĩ liên kết với tài khoản hiện tại.', 'error');
      return;
    }
    if ((currentDoctorProfile.workStatus || 'Đang làm việc') === nextStatus) return;

    openConfirm(
      'Xác nhận cập nhật tình trạng làm việc',
      `Bạn có chắc chắn muốn chuyển tình trạng công tác của "${currentDoctorProfile.name}" sang "${nextStatus}" không?`,
      async () => {
        await updateDoctor({
          ...currentDoctorProfile,
          workStatus: nextStatus,
        });
        notify(`Đã cập nhật tình trạng bác sĩ sang: ${nextStatus}`, 'success');
      },
      'primary'
    );
  };

  const handleChangeMyShiftStatus = (sch: Schedule, nextStatus: ScheduleShiftStatus) => {
    const currentStatus = sch.status || (sch.currentPatients >= sch.maxPatients ? 'Đã đầy' : 'Đang mở');
    if (currentStatus === nextStatus) return;
    openConfirm(
      'Xác nhận cập nhật trạng thái ca trực',
      `Bạn có chắc chắn muốn đổi trạng thái ca trực ngày ${sch.date} (${sch.timeSlot}) sang "${nextStatus}" không?`,
      async () => {
        await updateSchedule({
          ...sch,
          status: nextStatus,
        });
        notify(`Đã cập nhật trạng thái ca trực (${sch.date} · ${sch.timeSlot}) thành ${nextStatus}.`, 'success');
      },
      'primary'
    );
  };

  const myWorkStatus: DoctorWorkStatus = currentDoctorProfile?.workStatus || 'Đang làm việc';

  return (
    <div className="space-y-6 text-left">
      {/* Welcome doctor layout */}
      <div className="bg-gradient-to-r from-blue-700 to-teal-700 p-6 md:p-7 rounded-3xl text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase bg-white/20 px-2.5 py-1 rounded-lg text-white tracking-widest">
              Cổng lịch hẹn bác sĩ
            </span>
            <span className="text-[11px] font-bold bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-0.5 rounded-lg text-emerald-100">
              Tình trạng: {myWorkStatus}
            </span>
          </div>
          <h2 className="text-xl md:text-2xl font-extrabold">Chào Bác sĩ, {currentUser?.fullName}!</h2>
          <p className="text-xs text-blue-100/90 leading-relaxed max-w-2xl">
            {currentDoctorProfile
              ? `${currentDoctorProfile.specialtyName} · ${currentDoctorProfile.room || 'Phòng khám chuyên khoa'} · Mã BS: ${currentDoctorProfile.doctorCode || currentDoctorProfile.id}. Theo dõi danh sách bệnh nhân đã đặt lịch hẹn, lịch trực phân công và tình trạng ca khám.`
              : 'Theo dõi danh sách bệnh nhân đặt lịch hẹn, lịch trực phân công và tình trạng ca khám.'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <div className="bg-white/10 p-3.5 rounded-2xl border border-white/10 text-center">
            <span className="text-[10px] uppercase font-bold text-teal-200 block">Đã Check-In</span>
            <strong className="text-xl font-black text-white mt-0.5 block tabular-nums">
              {queuePatients.length}
            </strong>
          </div>
          <div className="bg-white/10 p-3.5 rounded-2xl border border-white/10 text-center">
            <span className="text-[10px] uppercase font-bold text-teal-200 block">Lịch hẹn sắp tới</span>
            <strong className="text-xl font-black text-white mt-0.5 block tabular-nums">
              {pendingConfirmationPatients.length + pendingApprovalPatients.length}
            </strong>
          </div>
          <div className="bg-white/10 p-3.5 rounded-2xl border border-white/10 text-center">
            <span className="text-[10px] uppercase font-bold text-teal-200 block">Ca trực</span>
            <strong className="text-xl font-black text-white mt-0.5 block tabular-nums">
              {mySchedules.length}
            </strong>
          </div>
        </div>
      </div>

      {/* Top Section Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('appointments')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSection === 'appointments'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <CalendarCheck size={15} />
            <span>Lịch hẹn &amp; Tiếp nhận</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold tabular-nums ${
                activeSection === 'appointments'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {assignedActiveBookings.length}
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
              className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold tabular-nums ${
                activeSection === 'schedules'
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {openHospitalSchedulesCount} ca mở
            </span>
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

        <span className="text-[11px] text-slate-500 px-3 hidden xl:inline">
          Phân công: <strong className="text-slate-700">{currentDoctorProfile?.room || 'Theo lịch trực'}</strong>
        </span>
      </div>

      {activeSection === 'appointments' && (
      <div className="space-y-6">
        {/* Merged Personal Assignment & Work Status Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 md:p-5 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-0.5">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">
                Phòng khám phân công
              </span>
              <strong className="text-xs font-extrabold text-slate-900 block">
                {currentDoctorProfile?.room || 'Chưa gán phòng cố định'}
              </strong>
              <span className="text-[11px] text-teal-700 font-medium block">
                {currentDoctorProfile?.specialtyName || 'Chuyên khoa bệnh viện'}
              </span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-0.5">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">
                Lịch trực cố định tuần
              </span>
              <strong className="text-xs font-extrabold text-slate-900 block">
                {currentDoctorProfile?.currentSchedule && currentDoctorProfile.currentSchedule.length > 0
                  ? currentDoctorProfile.currentSchedule.join(' · ')
                  : 'Thứ 2 – Thứ 6'}
              </strong>
              <span className="text-[11px] text-slate-500 block">
                {scheduleSummary.totalShifts} ca phân công ({scheduleSummary.openCount} ca mở)
              </span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-0.5">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">
                Định mức lượt khám của tôi
              </span>
              <strong className="text-xs font-extrabold text-slate-900 block tabular-nums">
                {scheduleSummary.totalBooked} / {scheduleSummary.totalCapacity} BN
              </strong>
              <span className="text-[11px] text-slate-500 block">
                {assignedActiveBookings.length} bệnh nhân chờ &amp; hẹn sắp tới
              </span>
            </div>
          </div>

          {currentDoctorProfile && (
            <div className="flex flex-wrap items-center gap-2 shrink-0 xl:border-l xl:border-slate-200 xl:pl-4">
              <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                <Activity size={14} className="text-teal-600" />
                <span>Tình trạng của tôi:</span>
              </span>
              <select
                id="doctor-self-workstatus-select"
                aria-label="Cập nhật tình trạng làm việc của bác sĩ"
                value={myWorkStatus}
                onChange={(e) => handleChangeMyWorkStatus(e.target.value as DoctorWorkStatus)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500 ${getWorkStatusBadgeStyle(
                  myWorkStatus
                )}`}
              >
                {DOCTOR_WORK_STATUSES.map((st) => (
                  <option key={st} value={st} className="bg-white text-slate-800">
                    {st}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Column 1: Checked-In waiting for room */}
        <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Users size={16} className="text-teal-600" />
              <span>Đã Check-In chờ vào phòng ({queuePatients.length})</span>
            </h3>
            <span className="px-2 py-0.5 rounded-lg bg-teal-50 text-teal-800 text-[10px] font-bold">
              Ưu tiên tiếp đón
            </span>
          </div>

          {queuePatients.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs space-y-1.5">
              <p>Chưa có bệnh nhân nào đã Check-in tại phòng khám của bạn.</p>
              <p className="text-[11px]">Lễ tân sẽ tiếp nhận và chuyển bệnh nhân Check-in vào danh sách này.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto custom-scrollbar-panel pr-1">
              {queuePatients.map((p) => (
                <div
                  key={p.id}
                  className="p-4 border border-teal-200 bg-teal-50/30 rounded-2xl space-y-2 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] bg-teal-100 text-teal-900 px-2 py-0.5 rounded-md font-black">
                      STT: {p.queueNumber || p.id}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-slate-600">
                      {p.appointmentTime} · {p.appointmentDate}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900">{p.patientName}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <Phone size={11} className="text-teal-600 shrink-0" />
                      <span className="font-mono">{p.patientPhone}</span>
                      <span>· {p.gender} · {p.dob}</span>
                    </p>
                  </div>
                  <p className="text-xs text-slate-700 bg-white/80 p-2.5 rounded-xl border border-teal-100">
                    <span className="font-semibold text-slate-500">Lý do đăng ký:</span> {p.reason}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Column 2: Confirmed upcoming bookings */}
        <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <CalendarCheck size={16} className="text-indigo-600" />
              <span>Lịch hẹn đã xác nhận ({pendingConfirmationPatients.length})</span>
            </h3>
            <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-800 text-[10px] font-bold">
              Chờ đến khám
            </span>
          </div>

          {pendingConfirmationPatients.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs">
              Hiện chưa có lịch hẹn đã xác nhận nào được phân công cho bạn.
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto custom-scrollbar-panel pr-1">
              {pendingConfirmationPatients.map((p) => (
                <div
                  key={p.id}
                  className="p-4 border border-indigo-100 bg-indigo-50/40 rounded-2xl space-y-2 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-md font-bold">
                      {p.id}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-indigo-700">
                      {p.appointmentTime} · {p.appointmentDate}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900">{p.patientName}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <Phone size={11} className="text-indigo-600 shrink-0" />
                      <span className="font-mono">{p.patientPhone}</span>
                      <span>· {p.gender} · {p.dob}</span>
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 bg-white/80 p-2.5 rounded-xl border border-indigo-100/80">
                    <span className="font-semibold text-slate-500">Lý do đăng ký:</span> {p.reason}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Column 3: Pending receptionist approval */}
        <div className="bg-white p-5 md:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Clock size={16} className="text-amber-600" />
              <span>Chờ lễ tân duyệt ({pendingApprovalPatients.length})</span>
            </h3>
            <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 text-[10px] font-bold">
              Đăng ký mới
            </span>
          </div>

          {pendingApprovalPatients.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs">
              Không có yêu cầu đặt lịch mới nào đang chờ quầy lễ tân duyệt.
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto custom-scrollbar-panel pr-1">
              {pendingApprovalPatients.map((p) => (
                <div
                  key={p.id}
                  className="p-4 border border-amber-200 bg-amber-50/50 rounded-2xl space-y-2 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md font-bold">
                      {p.id}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-amber-800">
                      {p.appointmentTime} · {p.appointmentDate}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900">{p.patientName}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <Phone size={11} className="text-amber-600 shrink-0" />
                      <span className="font-mono">{p.patientPhone}</span>
                      <span>· {p.gender} · {p.dob}</span>
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 bg-white/80 p-2.5 rounded-xl border border-amber-100">
                    <span className="font-semibold text-slate-500">Lý do đăng ký:</span> {p.reason}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>
      )}

      {/* SECTION 2: HOSPITAL-WIDE DUTY SCHEDULES & DOCTOR AVAILABILITY */}
      {activeSection === 'schedules' && (
        <div className="space-y-6">
          {/* Quick Doctor Availability Overview Across All Specialties */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <CalendarClock size={18} className="text-teal-600" />
                  <span>Lịch trực &amp; Ca khám Toàn bệnh viện ({filteredSchedules.length})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Xem lịch trực, tình trạng làm việc của các bác sĩ toàn viện để theo dõi ca khám và hướng dẫn bệnh nhân kịp thời.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setSchScope('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      schScope === 'all'
                        ? 'bg-white text-teal-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Toàn bệnh viện ({schedules.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSchScope('department')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      schScope === 'department'
                        ? 'bg-white text-teal-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Khoa của tôi
                  </button>
                  <button
                    type="button"
                    onClick={() => setSchScope('mine')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      schScope === 'mine'
                        ? 'bg-white text-teal-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Ca trực của tôi ({mySchedules.length})
                  </button>
                </div>

                {onViewFullSchedulesTable && (
                  <button
                    type="button"
                    onClick={onViewFullSchedulesTable}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold cursor-pointer"
                  >
                    <Maximize2 size={13} />
                    <span>Xem chi tiết cả bảng</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Tìm bác sĩ, khoa, phòng trực..."
                  value={schSearch}
                  onChange={(e) => setSchSearch(e.target.value)}
                  className="pl-8 pr-3 py-2 border border-slate-200 bg-slate-50 focus:bg-white rounded-xl text-xs w-56 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <select
                value={schDeptFilter}
                onChange={(e) => setSchDeptFilter(e.target.value)}
                aria-label="Lọc theo chuyên khoa"
                className="px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700 font-medium"
              >
                <option value="">Tất cả chuyên khoa</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={schDateFilter}
                onChange={(e) => setSchDateFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700"
              />

              <select
                value={schStatusFilter}
                onChange={(e) => setSchStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700"
              >
                <option value="">Tất cả tình trạng ca</option>
                {SHIFT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              {(schSearch || schDeptFilter || schDateFilter || schStatusFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSchSearch('');
                    setSchDeptFilter('');
                    setSchDateFilter('');
                    setSchStatusFilter('');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
                >
                  <RotateCcw size={12} />
                  <span>Xóa lọc</span>
                </button>
              )}
            </div>

            {/* Live Colleague Availability Quick Strip */}
            <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Activity size={13} className="text-teal-600" />
                  <span>Tình trạng làm việc bác sĩ toàn viện ({filteredDoctorsAvailability.length})</span>
                </span>
                <span className="text-[11px] text-slate-500">
                  Cập nhật trực tiếp từ các bác sĩ &amp; phòng ban
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 max-h-[168px] overflow-y-auto custom-scrollbar-panel pr-1">
                {filteredDoctorsAvailability.map((d) => {
                  const st = d.workStatus || 'Đang làm việc';
                  return (
                    <div
                      key={d.id}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <strong className="block text-slate-900 font-bold truncate">{d.name}</strong>
                        <span className="block text-[10px] text-slate-500 truncate">
                          {d.specialtyName} · {d.room || 'Phòng khám'}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 whitespace-nowrap ${getWorkStatusBadgeStyle(
                          st
                        )}`}
                      >
                        {st}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Duty Schedules Table */}
            <div className="border border-slate-200 rounded-xl overflow-x-auto overflow-y-auto max-h-[520px] custom-scrollbar-panel">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase border-b border-slate-200 sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
                  <tr>
                    <th className="py-3 px-3">Ngày trực &amp; Ca</th>
                    <th className="py-3 px-2.5">Khung giờ</th>
                    <th className="py-3 px-2.5">Bác sĩ trực</th>
                    <th className="py-3 px-2.5">Chuyên khoa &amp; Phòng khám</th>
                    <th className="py-3 px-2.5">Số lượt đặt</th>
                    <th className="py-3 px-2.5">Tình trạng ca</th>
                    <th className="py-3 px-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredSchedules.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400 italic">
                        Không có lịch trực nào phù hợp với bộ lọc hiện tại.
                      </td>
                    </tr>
                  ) : (
                    filteredSchedules.map((s) => {
                      const isMine = isScheduleForCurrentDoctor(s);
                      const computedStatus: ScheduleShiftStatus =
                        s.status || (s.currentPatients >= s.maxPatients ? 'Đã đầy' : 'Đang mở');
                      const ratio = Math.min(
                        100,
                        Math.round((s.currentPatients / Math.max(1, s.maxPatients)) * 100)
                      );
                      const docObj = doctors.find((d) => d.id === s.doctorId);
                      const docWorkStatus: DoctorWorkStatus = docObj?.workStatus || 'Đang làm việc';

                      return (
                        <tr key={s.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3 align-top tabular-nums">
                            <span className="font-mono font-bold text-slate-900 block">
                              {s.date}
                            </span>
                            <span className="text-[11px] text-teal-700 font-semibold block">
                              {s.shiftType || 'Ca hành chính'}
                            </span>
                          </td>
                          <td className="py-3 px-2.5 align-top font-mono font-bold text-slate-800 tabular-nums">
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-800">
                              <Clock size={12} className="text-teal-600 shrink-0" />
                              <span>{s.timeSlot}</span>
                            </span>
                          </td>
                          <td className="py-3 px-2.5 align-top">
                            <strong className="block text-slate-900 font-bold">
                              {s.doctorName}
                              {isMine ? ' (Tôi)' : ''}
                            </strong>
                            <span
                              className={`inline-block mt-0.5 px-1.5 py-0.5 rounded border text-[10px] font-bold ${getWorkStatusBadgeStyle(
                                docWorkStatus
                              )}`}
                            >
                              {docWorkStatus}
                            </span>
                          </td>
                          <td className="py-3 px-2.5 align-top">
                            <span className="font-semibold text-teal-700 block">
                              {s.departmentName || docObj?.specialtyName || 'Khoa Khám Bệnh'}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600 mt-0.5">
                              <DoorOpen size={11} className="text-slate-400 shrink-0" />
                              <span>{s.room || docObj?.room || 'Phòng khám'}</span>
                            </span>
                            {s.note && (
                              <span className="block text-[11px] text-slate-500 mt-0.5 max-w-[210px]">
                                {s.note}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-2.5 align-top tabular-nums">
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
                          <td className="py-3 px-2.5 align-top">
                            {isMine ? (
                              <select
                                value={computedStatus}
                                onChange={(e) =>
                                  handleChangeMyShiftStatus(
                                    s,
                                    e.target.value as ScheduleShiftStatus
                                  )
                                }
                                className={`px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer focus:outline-none ${getScheduleStatusStyle(
                                  computedStatus
                                )}`}
                              >
                                {SHIFT_STATUSES.map((st) => (
                                  <option key={st} value={st} className="bg-white text-slate-800">
                                    {st}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span
                                className={`inline-flex items-center px-2 py-1 rounded-lg border text-[11px] font-bold ${getScheduleStatusStyle(
                                  computedStatus
                                )}`}
                              >
                                {computedStatus}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top text-right">
                            {onViewScheduleDetail && (
                              <button
                                type="button"
                                onClick={() => onViewScheduleDetail(s.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 hover:border-teal-200 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                              >
                                <Eye size={12} />
                                <span>Xem chi tiết</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: DOCTOR PERSONAL PROFILE */}
      {activeSection === 'profile' && (
        <PersonalProfilePanel
          title="Quản Lý Thông Tin Cá Nhân Bác Sĩ"
          subtitle="Cập nhật số điện thoại, ngày sinh, giới tính, CCCD/Hộ chiếu, địa chỉ liên hệ và đổi mật khẩu tài khoản bác sĩ."
        />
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
