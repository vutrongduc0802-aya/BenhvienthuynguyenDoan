/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Search,
  RotateCcw,
  Eye,
  Printer,
  Download,
  ArrowUpDown,
  DoorOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ScheduleShiftStatus, ScheduleShiftType } from '../types';
import ConfirmDialog from './ConfirmDialog';

interface SchedulesFullTablePageProps {
  onBack: () => void;
  onViewScheduleDetail: (scheduleId: string) => void;
  canManage?: boolean;
}

const SHIFT_TYPES: ScheduleShiftType[] = [
  'Ca sáng',
  'Ca chiều',
  'Trực cấp cứu 24/7',
  'Trực đêm',
  'Trực cuối tuần',
];

const SHIFT_STATUSES: ScheduleShiftStatus[] = ['Đang mở', 'Đã đầy', 'Tạm hoãn', 'Hoàn thành'];

const WEEKDAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function formatWeekdayShort(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return WEEKDAY_VI[dt.getDay()] || '';
}

function getStatusBadgeStyle(status: ScheduleShiftStatus): string {
  if (status === 'Đang mở') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'Đã đầy') return 'bg-rose-50 text-rose-700 border-rose-200';
  if (status === 'Tạm hoãn') return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

export default function SchedulesFullTablePage({
  onBack,
  onViewScheduleDetail,
  canManage = false,
}: SchedulesFullTablePageProps) {
  const { schedules, doctors, departments, bookings, updateSchedule, notify } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterDeptId, setFilterDeptId] = useState('');
  const [filterShiftType, setFilterShiftType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [sortBy, setSortBy] = useState<'date_asc' | 'date_desc' | 'doctor' | 'load_desc'>('date_asc');

  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  const handleRunConfirm = async () => {
    if (!confirmState || isConfirmLoading) return;
    setIsConfirmLoading(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch (err: any) {
      notify(err?.message || 'Không thể cập nhật ca trực. Vui lòng thử lại.', 'error');
    } finally {
      setIsConfirmLoading(false);
    }
  };

  const todayIso = new Date().toISOString().split('T')[0];

  const enrichedSchedules = useMemo(() => {
    return schedules.map((sch) => {
      const docObj = doctors.find((d) => d.id === sch.doctorId);
      const effectiveDeptId = sch.departmentId || docObj?.specialtyId || '';
      const effectiveDeptName = sch.departmentName || docObj?.specialtyName || 'Chưa phân khoa';
      const effectiveStatus: ScheduleShiftStatus =
        sch.status || (sch.currentPatients >= sch.maxPatients ? 'Đã đầy' : 'Đang mở');
      const matchedCount = bookings.filter(
        (b) =>
          b.scheduleId === sch.id ||
          (b.doctorId === sch.doctorId && b.appointmentDate === sch.date)
      ).length;
      return {
        ...sch,
        departmentId: effectiveDeptId,
        departmentName: effectiveDeptName,
        shiftType: sch.shiftType || ('Ca sáng' as ScheduleShiftType),
        room: sch.room || docObj?.room || 'Phòng khám',
        status: effectiveStatus,
        doctorTitle: docObj?.title || '',
        doctorWorkStatus: docObj?.workStatus || 'Đang làm việc',
        matchedBookingsCount: matchedCount,
      };
    });
  }, [schedules, doctors, bookings]);

  const filteredSchedules = useMemo(() => {
    const filtered = enrichedSchedules.filter((sch) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        sch.doctorName.toLowerCase().includes(q) ||
        sch.id.toLowerCase().includes(q) ||
        sch.departmentName.toLowerCase().includes(q) ||
        (sch.room || '').toLowerCase().includes(q) ||
        (sch.note || '').toLowerCase().includes(q);
      const matchDate = !filterDate || sch.date === filterDate;
      const matchDept = !filterDeptId || sch.departmentId === filterDeptId;
      const matchType = !filterShiftType || sch.shiftType === filterShiftType;
      const matchStatus = !filterStatus || sch.status === filterStatus;
      return matchSearch && matchDate && matchDept && matchType && matchStatus;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'date_asc') {
        const d = a.date.localeCompare(b.date);
        return d !== 0 ? d : a.timeSlot.localeCompare(b.timeSlot);
      }
      if (sortBy === 'date_desc') {
        const d = b.date.localeCompare(a.date);
        return d !== 0 ? d : a.timeSlot.localeCompare(b.timeSlot);
      }
      if (sortBy === 'doctor') {
        return a.doctorName.localeCompare(b.doctorName, 'vi');
      }
      const ratioA = a.maxPatients > 0 ? a.currentPatients / a.maxPatients : 0;
      const ratioB = b.maxPatients > 0 ? b.currentPatients / b.maxPatients : 0;
      return ratioB - ratioA;
    });
  }, [
    enrichedSchedules,
    searchQuery,
    filterDate,
    filterDeptId,
    filterShiftType,
    filterStatus,
    sortBy,
  ]);

  const totalBooked = filteredSchedules.reduce((sum, s) => sum + s.currentPatients, 0);
  const totalCapacity = filteredSchedules.reduce((sum, s) => sum + s.maxPatients, 0);
  const openCount = filteredSchedules.filter((s) => s.status === 'Đang mở').length;
  const fullCount = filteredSchedules.filter((s) => s.status === 'Đã đầy').length;

  const handleExportCsv = () => {
    const headers = [
      'Mã ca',
      'Bác sĩ',
      'Chuyên khoa',
      'Ngày trực',
      'Loại ca',
      'Khung giờ',
      'Phòng trực',
      'Đã đăng ký',
      'Định mức tối đa',
      'Trạng thái',
      'Ghi chú',
    ];
    const escapeCell = (val: string | number) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const rows = filteredSchedules.map((s) =>
      [
        s.id,
        s.doctorName,
        s.departmentName,
        s.date,
        s.shiftType,
        s.timeSlot,
        s.room,
        s.currentPatients,
        s.maxPatients,
        s.status,
        s.note || '',
      ]
        .map(escapeCell)
        .join(',')
    );
    const csvContent = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bang-lich-truc-${todayIso}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Đã xuất toàn bộ bảng lịch trực sang file CSV (Excel)!', 'success');
  };

  return (
    <div className="w-full max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 pb-28 space-y-6 text-left animate-fadeIn">
      {/* Top Action Bar */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer shadow-sm transition-colors"
        >
          <ArrowLeft size={15} />
          <span>Quay lại Lịch trực &amp; Ca khám</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer shadow-sm transition-colors"
          >
            <Download size={14} className="text-teal-700" />
            <span>Xuất CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer shadow-sm transition-colors"
          >
            <Printer size={14} />
            <span>In toàn bộ bảng</span>
          </button>
        </div>
      </div>

      {/* Dedicated Full-Table Page Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-emerald-950 rounded-2xl p-6 md:p-7 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-300">
            <CalendarClock size={16} />
            <span>Bảng Chi Tiết Toàn Bộ Lịch Trực &amp; Ca Trực</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
            Danh Sách Ca Trực Chuyên Khoa ({filteredSchedules.length})
          </h1>
          <p className="text-xs md:text-sm text-slate-300 max-w-2xl">
            Hiển thị đầy đủ toàn bộ lịch trực của các bác sĩ theo khoa, phòng trực, khung giờ, công suất tiếp nhận và trạng thái ca.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0 text-left">
          <div className="bg-white/10 border border-white/10 rounded-xl px-4 py-2.5">
            <span className="text-[11px] text-slate-300 block">Số ca hiển thị</span>
            <strong className="text-lg font-extrabold font-mono text-white">
              {filteredSchedules.length}
            </strong>
          </div>
          <div className="bg-white/10 border border-white/10 rounded-xl px-4 py-2.5">
            <span className="text-[11px] text-slate-300 block">Ca đang mở</span>
            <strong className="text-lg font-extrabold font-mono text-emerald-300">
              {openCount}
            </strong>
          </div>
          <div className="bg-white/10 border border-white/10 rounded-xl px-4 py-2.5">
            <span className="text-[11px] text-slate-300 block">Ca đã đầy</span>
            <strong className="text-lg font-extrabold font-mono text-rose-300">
              {fullCount}
            </strong>
          </div>
          <div className="bg-white/10 border border-white/10 rounded-xl px-4 py-2.5">
            <span className="text-[11px] text-slate-300 block">Định mức BN</span>
            <strong className="text-lg font-extrabold font-mono text-teal-200">
              {totalBooked}/{totalCapacity}
            </strong>
          </div>
        </div>
      </div>

      {/* Filters & Sorting Workspace */}
      <div className="print:hidden bg-white border border-slate-200 rounded-2xl p-4 md:p-5 space-y-3 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm mã ca, bác sĩ, khoa, phòng trực, ghi chú..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:border-teal-600 min-h-[40px]"
            />
          </div>

          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            aria-label="Lọc theo ngày trực"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:border-teal-600 min-h-[40px]"
          />

          <select
            value={filterDeptId}
            onChange={(e) => setFilterDeptId(e.target.value)}
            aria-label="Lọc theo chuyên khoa"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:border-teal-600 min-h-[40px]"
          >
            <option value="">Tất cả chuyên khoa</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={filterShiftType}
            onChange={(e) => setFilterShiftType(e.target.value)}
            aria-label="Lọc theo loại ca trực"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:border-teal-600 min-h-[40px]"
          >
            <option value="">Tất cả loại ca</option>
            {SHIFT_TYPES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="relative">
            <ArrowUpDown
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sắp xếp bảng"
              className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-teal-600 min-h-[40px]"
            >
              <option value="date_asc">Ngày tăng dần</option>
              <option value="date_desc">Ngày mới nhất</option>
              <option value="doctor">Tên bác sĩ A-Z</option>
              <option value="load_desc">Công suất cao nhất</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {['', ...SHIFT_STATUSES].map((st) => (
              <button
                key={st || 'all'}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  filterStatus === st
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st || 'Tất cả trạng thái'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterDate(filterDate === todayIso ? '' : todayIso)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                filterDate === todayIso
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {filterDate === todayIso ? 'Đang lọc: Hôm nay' : 'Ca hôm nay'}
            </button>

            {(searchQuery || filterDate || filterDeptId || filterShiftType || filterStatus) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setFilterDate('');
                  setFilterDeptId('');
                  setFilterShiftType('');
                  setFilterStatus('');
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Xóa lọc</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full Scrollable Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-y-auto max-h-[68vh] custom-scrollbar-panel print:max-h-none print:overflow-visible">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase text-[11px] sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
              <tr>
                <th className="py-3 px-2.5"># / Mã ca</th>
                <th className="py-3 px-2.5">Bác sĩ &amp; Chuyên khoa</th>
                <th className="py-3 px-2.5">Ngày trực</th>
                <th className="py-3 px-2.5">Loại ca &amp; Khung giờ</th>
                <th className="py-3 px-2.5">Phòng trực</th>
                <th className="py-3 px-2.5 text-center">Định mức BN</th>
                <th className="py-3 px-2.5">Ghi chú nhiệm vụ</th>
                <th className="py-3 px-2.5">Trạng thái</th>
                <th className="py-3 px-2.5 text-center print:hidden">Chi tiết ca</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredSchedules.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    Không tìm thấy ca trực nào khớp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredSchedules.map((sch, idx) => {
                  const pct =
                    sch.maxPatients > 0
                      ? Math.min(100, Math.round((sch.currentPatients / sch.maxPatients) * 100))
                      : 0;
                  const weekday = formatWeekdayShort(sch.date);

                  return (
                    <tr key={sch.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-2.5">
                        <span className="text-[11px] text-slate-400 font-mono mr-1">
                          {idx + 1}.
                        </span>
                        <span className="font-mono font-bold text-teal-700">{sch.id}</span>
                      </td>
                      <td className="py-3 px-2.5">
                        <div className="font-bold text-slate-900 text-sm">
                          {sch.doctorName}
                        </div>
                        <div className="text-xs text-teal-700 font-medium">
                          {sch.departmentName}
                        </div>
                        <span className="text-[10px] text-slate-500">
                          {sch.doctorWorkStatus}
                        </span>
                      </td>
                      <td className="py-3 px-2.5">
                        <span className="font-mono font-bold text-slate-900 block">
                          {sch.date}
                        </span>
                        {weekday && (
                          <span className="text-[11px] text-slate-500 font-semibold">
                            {weekday}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-2.5">
                        <span className="font-bold text-teal-800 block">{sch.shiftType}</span>
                        <span className="font-mono text-slate-600">{sch.timeSlot}</span>
                      </td>
                      <td className="py-3 px-2.5">
                        <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                          <DoorOpen size={12} className="text-slate-400 shrink-0" />
                          <span>{sch.room}</span>
                        </span>
                      </td>
                      <td className="py-3 px-2.5 text-center">
                        <div className="font-mono tabular-nums font-bold text-slate-900">
                          {sch.currentPatients} / {sch.maxPatients} BN
                        </div>
                        <div className="w-20 mx-auto bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                          <div
                            className={`h-full rounded-full ${
                              sch.currentPatients >= sch.maxPatients
                                ? 'bg-rose-500'
                                : 'bg-teal-600'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Còn {Math.max(0, sch.maxPatients - sch.currentPatients)} lượt · {sch.matchedBookingsCount} phiếu
                        </span>
                      </td>
                      <td className="py-3 px-2.5 max-w-[180px] text-slate-600">
                        {sch.note ? (
                          <p className="line-clamp-2">{sch.note}</p>
                        ) : (
                          <span className="text-slate-400 italic">Theo lịch phân công</span>
                        )}
                      </td>
                      <td className="py-3 px-2.5">
                        {canManage ? (
                          <select
                            value={sch.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value as ScheduleShiftStatus;
                              setConfirmState({
                                title: 'Xác nhận đổi trạng thái ca trực',
                                message: `Bạn có chắc chắn muốn chuyển trạng thái ca trực (${sch.doctorName} · ${sch.timeSlot}) sang "${nextStatus}" không?`,
                                onConfirm: async () => {
                                  await updateSchedule({ ...sch, status: nextStatus });
                                  notify(
                                    `Đã đổi trạng thái ca trực (${sch.doctorName}) sang "${nextStatus}".`,
                                    'success'
                                  );
                                },
                              });
                            }}
                            className={`px-2 py-1.5 rounded-lg border text-xs font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500 ${getStatusBadgeStyle(
                              sch.status
                            )}`}
                          >
                            {SHIFT_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-xs font-bold ${getStatusBadgeStyle(
                              sch.status
                            )}`}
                          >
                            {sch.status}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap print:hidden">
                        <button
                          type="button"
                          onClick={() => onViewScheduleDetail(sch.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 hover:border-teal-200 font-bold cursor-pointer transition-colors"
                        >
                          <Eye size={13} />
                          <span>Xem chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        tone="primary"
        isLoading={isConfirmLoading}
        onConfirm={handleRunConfirm}
        onCancel={() => {
          if (!isConfirmLoading) setConfirmState(null);
        }}
      />
    </div>
  );
}
