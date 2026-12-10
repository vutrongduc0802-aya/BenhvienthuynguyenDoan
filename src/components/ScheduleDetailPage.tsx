/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Clock,
  MapPin,
  Users,
  Stethoscope,
  Building2,
  ClipboardList,
  Printer,
  AlertCircle,
  Phone,
  BadgeInfo,
  Calendar,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Booking, ScheduleShiftStatus } from '../types';

interface ScheduleDetailPageProps {
  scheduleId: string;
  onBack: () => void;
}

const WEEKDAY_VI = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];

function formatDateWithWeekday(dateStr: string): string {
  if (!dateStr) return 'Chưa xác định';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  const weekday = WEEKDAY_VI[dt.getDay()] || '';
  const dd = String(d).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return `${weekday}, ${dd}/${mm}/${y}`;
}

function getStatusBadgeStyle(status: ScheduleShiftStatus): string {
  if (status === 'Đang mở') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'Đã đầy') return 'bg-rose-50 text-rose-700 border-rose-200';
  if (status === 'Tạm hoãn') return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function getBookingStatusBadge(status: Booking['status']) {
  switch (status) {
    case 'Pending':
      return (
        <span className="inline-flex px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
          Chờ xác nhận
        </span>
      );
    case 'Confirmed':
      return (
        <span className="inline-flex px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-bold">
          Đã xác nhận
        </span>
      );
    case 'Checked-In':
      return (
        <span className="inline-flex px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
          Đã Check-in
        </span>
      );
    case 'Completed':
      return (
        <span className="inline-flex px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
          Khám xong
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
          Đã hủy
        </span>
      );
  }
}

export default function ScheduleDetailPage({
  scheduleId,
  onBack,
}: ScheduleDetailPageProps) {
  const { schedules, doctors, departments, bookings } = useApp();

  const schedule = useMemo(
    () => schedules.find((s) => s.id === scheduleId) || null,
    [schedules, scheduleId]
  );

  const doctor = useMemo(() => {
    if (!schedule) return null;
    return doctors.find((d) => d.id === schedule.doctorId) || null;
  }, [doctors, schedule]);

  const department = useMemo(() => {
    if (!schedule) return null;
    const targetDeptId = schedule.departmentId || doctor?.specialtyId;
    return departments.find((d) => d.id === targetDeptId) || null;
  }, [departments, schedule, doctor]);

  const matchedBookings = useMemo(() => {
    if (!schedule) return [];
    return bookings.filter(
      (b) =>
        b.scheduleId === schedule.id ||
        (b.doctorId === schedule.doctorId && b.appointmentDate === schedule.date)
    );
  }, [bookings, schedule]);

  if (!schedule) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 md:px-6 py-10 space-y-6 text-left">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer shadow-sm"
        >
          <ArrowLeft size={15} />
          <span>Quay lại danh sách lịch trực</span>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-sm">
          <AlertCircle size={36} className="mx-auto text-amber-500" />
          <h2 className="text-lg font-extrabold text-slate-900">
            Không tìm thấy thông tin ca trực
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Ca trực mã <span className="font-mono font-bold text-slate-700">{scheduleId}</span> không tồn tại hoặc đã bị gỡ khỏi hệ thống.
          </p>
        </div>
      </div>
    );
  }

  const effectiveStatus: ScheduleShiftStatus =
    schedule.status ||
    (schedule.currentPatients >= schedule.maxPatients ? 'Đã đầy' : 'Đang mở');
  const effectiveShiftType = schedule.shiftType || 'Ca sáng';
  const effectiveDeptName =
    schedule.departmentName || department?.name || doctor?.specialtyName || 'Chưa phân khoa';
  const effectiveRoom =
    schedule.room || doctor?.room || 'Phòng khám chuyên khoa';
  const capacityPct =
    schedule.maxPatients > 0
      ? Math.min(100, Math.round((schedule.currentPatients / schedule.maxPatients) * 100))
      : 0;
  const remainingSlots = Math.max(0, schedule.maxPatients - schedule.currentPatients);

  const completedCount = matchedBookings.filter((b) => b.status === 'Completed').length;
  const activeCount = matchedBookings.filter(
    (b) => b.status === 'Pending' || b.status === 'Confirmed' || b.status === 'Checked-In'
  ).length;
  const cancelledCount = matchedBookings.filter((b) => b.status === 'Cancelled').length;

  return (
    <div className="w-full max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 pb-28 space-y-6 text-left animate-fadeIn">
      {/* Top Navigation & Action Bar */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer shadow-sm transition-colors"
        >
          <ArrowLeft size={15} />
          <span>Quay lại Lịch trực &amp; Ca khám</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer shadow-sm transition-colors"
        >
          <Printer size={15} />
          <span>In chi tiết ca trực</span>
        </button>
      </div>

      {/* Dedicated Shift Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-emerald-950 rounded-2xl p-6 md:p-8 text-white shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                <CalendarClock size={14} />
                <span>Chi Tiết Lịch Trực &amp; Ca Trực</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-white/10 border border-white/15 font-mono text-xs font-bold text-white">
                {schedule.id}
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              {effectiveShiftType} · {schedule.timeSlot}
            </h1>

            <p className="text-xs md:text-sm text-slate-300 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} className="text-emerald-300" />
                <span>{formatDateWithWeekday(schedule.date)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 size={14} className="text-emerald-300" />
                <span>{effectiveDeptName}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} className="text-emerald-300" />
                <span>{effectiveRoom}</span>
              </span>
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <span
              className={`inline-flex items-center px-3.5 py-1.5 rounded-xl border text-xs font-extrabold ${getStatusBadgeStyle(
                effectiveStatus
              )}`}
            >
              Trạng thái: {effectiveStatus}
            </span>
            <span className="text-xs text-slate-300 font-mono">
              Định mức tiếp nhận: <strong className="text-white">{schedule.currentPatients}/{schedule.maxPatients} BN</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Core Schedule & Shift Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
            <Clock size={15} className="text-teal-600" />
            <span>Thời gian &amp; Khung giờ trực</span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
              <span className="text-slate-500">Ngày trực:</span>
              <strong className="text-slate-900">{formatDateWithWeekday(schedule.date)}</strong>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
              <span className="text-slate-500">Mã ngày (ISO):</span>
              <span className="font-mono font-bold text-slate-700">{schedule.date}</span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
              <span className="text-slate-500">Loại ca trực:</span>
              <strong className="text-teal-700">{effectiveShiftType}</strong>
            </div>
            <div className="flex justify-between gap-2 py-1">
              <span className="text-slate-500">Khung giờ:</span>
              <span className="font-mono font-extrabold text-slate-900">{schedule.timeSlot}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
            <MapPin size={15} className="text-teal-600" />
            <span>Khoa &amp; Phòng trực</span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
              <span className="text-slate-500">Chuyên khoa:</span>
              <strong className="text-teal-800 text-right">{effectiveDeptName}</strong>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
              <span className="text-slate-500">Phòng / Khu vực:</span>
              <strong className="text-slate-900 text-right">{effectiveRoom}</strong>
            </div>
            {department?.description && (
              <p className="text-[11px] text-slate-500 leading-relaxed pt-1 line-clamp-3">
                {department.description}
              </p>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
            <Users size={15} className="text-teal-600" />
            <span>Công suất &amp; Định mức ca</span>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-baseline justify-between">
              <strong className="text-2xl font-mono font-extrabold text-slate-900 tabular-nums">
                {schedule.currentPatients} / {schedule.maxPatients}
              </strong>
              <span className="font-mono font-bold text-teal-700">{capacityPct}% lấp đầy</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  capacityPct >= 100
                    ? 'bg-rose-500'
                    : capacityPct >= 75
                    ? 'bg-amber-500'
                    : 'bg-teal-600'
                }`}
                style={{ width: `${capacityPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500 pt-1">
              <span>
                Số lượt còn trống:{' '}
                <strong className="text-slate-800">{remainingSlots} lượt</strong>
              </span>
              <span>
                Phiếu liên kết:{' '}
                <strong className="text-slate-800">{matchedBookings.length} phiếu</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Doctor & Shift Task Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Doctor On Duty */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
            <Stethoscope size={16} className="text-teal-600" />
            <span>Bác sĩ phụ trách ca trực</span>
          </h2>

          <div className="flex flex-col sm:flex-row gap-4 items-start">
            {doctor?.imageUrl ? (
              <img
                src={doctor.imageUrl}
                alt={doctor.name}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0 bg-slate-100"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0">
                <Stethoscope size={28} />
              </div>
            )}

            <div className="flex-1 space-y-2 text-xs min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900">
                  {doctor ? `${doctor.title ? doctor.title + ' ' : ''}${doctor.name}` : schedule.doctorName}
                </h3>
                {doctor?.doctorCode && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[11px] font-bold">
                    {doctor.doctorCode}
                  </span>
                )}
                {doctor?.workStatus && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                    {doctor.workStatus}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                <p>
                  <strong>Chuyên khoa:</strong>{' '}
                  <span className="text-teal-700 font-semibold">
                    {doctor?.specialtyName || effectiveDeptName}
                  </span>
                </p>
                <p>
                  <strong>Phòng khám chính:</strong>{' '}
                  <span className="font-semibold text-slate-800">
                    {doctor?.room || effectiveRoom}
                  </span>
                </p>
              </div>

              {doctor?.experience && (
                <p className="text-slate-600 leading-relaxed bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                  <strong className="text-slate-800">Kinh nghiệm chuyên môn:</strong>{' '}
                  {doctor.experience}
                </p>
              )}

              {doctor?.currentSchedule && doctor.currentSchedule.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-slate-500 mr-1">
                    Lịch làm việc định kỳ:
                  </span>
                  {doctor.currentSchedule.map((day) => (
                    <span
                      key={day}
                      className="px-2 py-0.5 rounded-md bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-semibold"
                    >
                      {day}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Duty Note & Guidelines */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
            <BadgeInfo size={16} className="text-teal-600" />
            <span>Nhiệm vụ &amp; Ghi chú ca trực</span>
          </h2>

          <div className="p-4 rounded-xl bg-teal-50/50 border border-teal-200/80 text-xs text-slate-700 leading-relaxed space-y-2">
            <strong className="text-teal-900 block">Nội dung phân công:</strong>
            <p>
              {schedule.note?.trim()
                ? schedule.note
                : `Thực hiện tiếp đón, hướng dẫn đăng ký và khám chuyên khoa tại ${effectiveRoom} (${effectiveDeptName}) trong khung giờ ${schedule.timeSlot}.`}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center text-xs pt-1">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 block">Đang chờ / Khám</span>
              <strong className="text-base font-mono font-extrabold text-indigo-700 mt-0.5 block">
                {activeCount}
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 block">Đã hoàn thành</span>
              <strong className="text-base font-mono font-extrabold text-emerald-700 mt-0.5 block">
                {completedCount}
              </strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 block">Đã hủy</span>
              <strong className="text-base font-mono font-extrabold text-rose-600 mt-0.5 block">
                {cancelledCount}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Patients List For This Shift */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <ClipboardList size={16} className="text-teal-600" />
              <span>Danh sách bệnh nhân đăng ký trong ca trực ({matchedBookings.length})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tổng hợp toàn bộ lịch hẹn gắn với ca trực {schedule.id} hoặc bác sĩ phụ trách trong ngày {schedule.date}.
            </p>
          </div>
        </div>

        {matchedBookings.length === 0 ? (
          <div className="py-12 px-4 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-600">
              Chưa có bệnh nhân nào đặt lịch trong ca trực này.
            </p>
            <p>Khi bệnh nhân hoặc quầy lễ tân đăng ký vào ca, danh sách sẽ hiển thị tại đây.</p>
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl overflow-y-auto max-h-[460px] custom-scrollbar-panel print:max-h-none print:overflow-visible">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[11px] border-b border-slate-200 sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
                <tr>
                  <th className="py-3 px-3">Mã phiếu / STT</th>
                  <th className="py-3 px-3">Bệnh nhân</th>
                  <th className="py-3 px-3">Giờ hẹn</th>
                  <th className="py-3 px-3">Lý do khám / Triệu chứng</th>
                  <th className="py-3 px-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {matchedBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3">
                      <span className="font-mono font-bold text-teal-700 block">{b.id}</span>
                      {b.queueNumber && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                          STT: {b.queueNumber}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <strong className="text-slate-900 block">{b.patientName}</strong>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Phone size={11} className="text-slate-400 shrink-0" />
                        <span>
                          {b.patientPhone} · {b.gender} ({b.dob})
                        </span>
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-800">
                      {b.appointmentTime}
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-xs">
                      <p className="line-clamp-2">{b.reason || 'Khám chuyên khoa theo lịch hẹn'}</p>
                    </td>
                    <td className="py-3 px-3">
                      {getBookingStatusBadge(b.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
