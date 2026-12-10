/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Plus,
  Edit3,
  Trash2,
  Eye,
  Search,
  RotateCcw,
  X,
  Clock,
  MapPin,
  Users,
  Maximize2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DEPARTMENTS as SEED_DEPARTMENTS } from '../../data';
import { Schedule, ScheduleShiftStatus, ScheduleShiftType } from '../../types';

interface AdminSchedulesPanelProps {
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onConfirm: (title: string, message: string, onConfirm: () => Promise<void> | void) => void;
  onViewScheduleDetail?: (scheduleId: string) => void;
  onViewFullTable?: () => void;
}

const SHIFT_TYPES: ScheduleShiftType[] = [
  'Ca sáng',
  'Ca chiều',
  'Trực cấp cứu 24/7',
  'Trực đêm',
  'Trực cuối tuần',
];

const SHIFT_STATUSES: ScheduleShiftStatus[] = ['Đang mở', 'Đã đầy', 'Tạm hoãn', 'Hoàn thành'];

const PRESET_SLOTS = [
  { value: '07:30-08:30', label: '07:30 - 08:30 (Ca Sáng)' },
  { value: '08:30-09:30', label: '08:30 - 09:30 (Ca Sáng)' },
  { value: '09:30-10:30', label: '09:30 - 10:30 (Ca Sáng)' },
  { value: '13:30-14:30', label: '13:30 - 14:30 (Ca Chiều)' },
  { value: '14:30-15:30', label: '14:30 - 15:30 (Ca Chiều)' },
  { value: '15:30-16:30', label: '15:30 - 16:30 (Ca Chiều)' },
  { value: '17:00-07:00', label: '17:00 - 07:00 (Trực Đêm)' },
  { value: '07:00-07:00', label: '07:00 - 07:00 (Trực 24/7)' },
];

export default function AdminSchedulesPanel({
  onNotify,
  onConfirm,
  onViewScheduleDetail,
  onViewFullTable,
}: AdminSchedulesPanelProps) {
  const { schedules, doctors, departments, bookings, addSchedule, updateSchedule, deleteSchedule } =
    useApp();

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterDeptId, setFilterDeptId] = useState('');
  const [filterShiftType, setFilterShiftType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals
  const [viewedSchedule, setViewedSchedule] = useState<Schedule | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);

  // Add / Edit Form
  const [editingSch, setEditingSch] = useState<Schedule | null>(null);
  const [schDoctorId, setSchDoctorId] = useState('');
  const [schDeptId, setSchDeptId] = useState('');
  const [schDate, setSchDate] = useState('');
  const [schShiftType, setSchShiftType] = useState<ScheduleShiftType>('Ca sáng');
  const [schTimeSlot, setSchTimeSlot] = useState('07:30-08:30');
  const [isCustomSlot, setIsCustomSlot] = useState(false);
  const [customTimeSlot, setCustomTimeSlot] = useState('');
  const [schRoom, setSchRoom] = useState('');
  const [schMaxPatients, setSchMaxPatients] = useState(5);
  const [schStatus, setSchStatus] = useState<ScheduleShiftStatus>('Đang mở');
  const [schNote, setSchNote] = useState('');

  const todayIso = new Date().toISOString().split('T')[0];

  const clearForm = () => {
    setEditingSch(null);
    setSchDoctorId('');
    setSchDeptId('');
    setSchDate(todayIso);
    setSchShiftType('Ca sáng');
    setSchTimeSlot('07:30-08:30');
    setIsCustomSlot(false);
    setCustomTimeSlot('');
    setSchRoom('');
    setSchMaxPatients(5);
    setSchStatus('Đang mở');
    setSchNote('');
  };

  const openCreateModal = () => {
    clearForm();
    setShowFormModal(true);
  };

  const handleDoctorChange = (doctorId: string) => {
    setSchDoctorId(doctorId);
    const docObj = doctors.find((d) => d.id === doctorId);
    if (docObj) {
      setSchDeptId(docObj.specialtyId);
      if (!schRoom || !editingSch) {
        setSchRoom(docObj.room || '');
      }
    }
  };

  const handleEditClick = (sch: Schedule) => {
    setEditingSch(sch);
    setSchDoctorId(sch.doctorId);
    const docObj = doctors.find((d) => d.id === sch.doctorId);
    setSchDeptId(sch.departmentId || docObj?.specialtyId || '');
    setSchDate(sch.date);
    setSchShiftType(sch.shiftType || 'Ca sáng');

    const isPreset = PRESET_SLOTS.some((p) => p.value === sch.timeSlot);
    if (isPreset) {
      setIsCustomSlot(false);
      setSchTimeSlot(sch.timeSlot);
      setCustomTimeSlot('');
    } else {
      setIsCustomSlot(true);
      setCustomTimeSlot(sch.timeSlot);
    }

    setSchRoom(sch.room || docObj?.room || '');
    setSchMaxPatients(sch.maxPatients);
    setSchStatus(sch.status || (sch.currentPatients >= sch.maxPatients ? 'Đã đầy' : 'Đang mở'));
    setSchNote(sch.note || '');
    setShowFormModal(true);
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schDoctorId) return onNotify('Vui lòng chọn bác sĩ phụ trách ca trực!', 'error');
    if (!schDate) return onNotify('Vui lòng chọn ngày trực!', 'error');

    const finalSlot = isCustomSlot ? customTimeSlot.trim() : schTimeSlot;
    if (!finalSlot) return onNotify('Vui lòng nhập khung giờ ca trực!', 'error');

    const docObj = doctors.find((d) => d.id === schDoctorId);
    const deptObj = departments.find((d) => d.id === (schDeptId || docObj?.specialtyId));

    const payload = {
      doctorId: schDoctorId,
      doctorName: docObj ? docObj.name : 'Bác sĩ',
      departmentId: deptObj?.id || docObj?.specialtyId || '',
      departmentName: deptObj?.name || docObj?.specialtyName || '',
      date: schDate,
      timeSlot: finalSlot,
      shiftType: schShiftType,
      room: schRoom.trim() || docObj?.room || 'Phòng khám chuyên khoa',
      status: schStatus,
      note: schNote.trim(),
      maxPatients: Number(schMaxPatients) || 5,
    };

    onConfirm(
      editingSch ? 'Xác nhận cập nhật ca trực' : 'Xác nhận phân công ca trực mới',
      editingSch
        ? `Bạn có chắc chắn muốn lưu thay đổi ca trực của "${payload.doctorName}" ngày ${payload.date} (${payload.timeSlot}) không?`
        : `Bạn có chắc chắn muốn khởi tạo ca trực mới cho "${payload.doctorName}" ngày ${payload.date} (${payload.timeSlot}) không?`,
      async () => {
        if (editingSch) {
          await updateSchedule({
            ...editingSch,
            ...payload,
          });
          onNotify('Đã cập nhật chi tiết lịch trực & ca trực thành công!', 'success');
        } else {
          await addSchedule({
            ...payload,
            currentPatients: 0,
          });
          onNotify('Đã khởi tạo lịch trực & ca trực mới thành công!', 'success');
        }

        clearForm();
        setShowFormModal(false);
      }
    );
  };

  // Enrich schedules with department info if missing
  const enrichedSchedules = useMemo(() => {
    return schedules.map((sch) => {
      const docObj = doctors.find((d) => d.id === sch.doctorId);
      const effectiveDeptId = sch.departmentId || docObj?.specialtyId || '';
      const effectiveDeptName = sch.departmentName || docObj?.specialtyName || 'Chưa phân khoa';
      const effectiveStatus: ScheduleShiftStatus =
        sch.status || (sch.currentPatients >= sch.maxPatients ? 'Đã đầy' : 'Đang mở');
      return {
        ...sch,
        departmentId: effectiveDeptId,
        departmentName: effectiveDeptName,
        shiftType: sch.shiftType || ('Ca sáng' as ScheduleShiftType),
        room: sch.room || docObj?.room || 'Phòng khám',
        status: effectiveStatus,
      };
    });
  }, [schedules, doctors]);

  const filteredSchedules = useMemo(() => {
    return enrichedSchedules.filter((sch) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        sch.doctorName.toLowerCase().includes(q) ||
        sch.id.toLowerCase().includes(q) ||
        (sch.room || '').toLowerCase().includes(q) ||
        (sch.note || '').toLowerCase().includes(q);
      const matchDate = !filterDate || sch.date === filterDate;
      const matchDept = !filterDeptId || sch.departmentId === filterDeptId;
      const matchType = !filterShiftType || sch.shiftType === filterShiftType;
      const matchStatus = !filterStatus || sch.status === filterStatus;
      return matchSearch && matchDate && matchDept && matchType && matchStatus;
    });
  }, [enrichedSchedules, searchQuery, filterDate, filterDeptId, filterShiftType, filterStatus]);

  // Summary metrics
  const totalCapacity = enrichedSchedules.reduce((sum, s) => sum + s.maxPatients, 0);
  const totalBooked = enrichedSchedules.reduce((sum, s) => sum + s.currentPatients, 0);
  const emergencyOrNightCount = enrichedSchedules.filter(
    (s) => s.shiftType === 'Trực cấp cứu 24/7' || s.shiftType === 'Trực đêm'
  ).length;
  const openCount = enrichedSchedules.filter((s) => s.status === 'Đang mở').length;

  const getStatusBadgeStyle = (status: ScheduleShiftStatus) => {
    if (status === 'Đang mở') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Đã đầy') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (status === 'Tạm hoãn') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getMatchedBookingsForSchedule = (sch: Schedule) => {
    return bookings.filter(
      (b) =>
        b.scheduleId === sch.id ||
        (b.doctorId === sch.doctorId && b.appointmentDate === sch.date)
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-500 block">Tổng số ca trực</span>
          <strong className="text-xl font-mono tabular-nums font-extrabold text-slate-900 mt-1 block">
            {enrichedSchedules.length} ca
          </strong>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-500 block">Ca đang mở đăng ký</span>
          <strong className="text-xl font-mono tabular-nums font-extrabold text-emerald-700 mt-1 block">
            {openCount} ca
          </strong>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-500 block">Ca trực 24/7 &amp; Trực đêm</span>
          <strong className="text-xl font-mono tabular-nums font-extrabold text-teal-700 mt-1 block">
            {emergencyOrNightCount} ca
          </strong>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-500 block">Định mức tiếp nhận</span>
          <strong className="text-xl font-mono tabular-nums font-extrabold text-slate-900 mt-1 block">
            {totalBooked} / {totalCapacity} BN
          </strong>
        </div>
      </div>

      {/* Full-Width Schedules Table Workspace */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Lịch Chi Tiết &amp; Phân Công Ca Trực ({filteredSchedules.length}/{enrichedSchedules.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Quản lý theo từng khung giờ, loại ca trực, phòng trực, đổi trạng thái nhanh và xem bệnh nhân đã đặt.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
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
                className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>Xóa bộ lọc</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus size={15} />
              <span>Phân công ca trực mới</span>
            </button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm bác sĩ, phòng trực, ghi chú..."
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
            <option value="">Tất cả khoa</option>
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

          <button
            type="button"
            onClick={() => setFilterDate(filterDate === todayIso ? '' : todayIso)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors min-h-[40px] ${
              filterDate === todayIso
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {filterDate === todayIso ? 'Đang lọc: Hôm nay' : 'Lọc ca Hôm nay'}
          </button>
        </div>

        {/* Status Quick Filter Pills + Full Table View Button */}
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

          {onViewFullTable && (
            <button
              type="button"
              onClick={onViewFullTable}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold cursor-pointer transition-colors shrink-0"
              title="Mở trang mới hiển thị chi tiết toàn bộ bảng lịch trực"
            >
              <Maximize2 size={14} />
              <span>Xem chi tiết cả bảng</span>
            </button>
          )}
        </div>

        {/* Bounded Scrollable Table */}
        <div className="border border-slate-200 rounded-xl overflow-y-auto max-h-[440px] custom-scrollbar-panel">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
              <tr>
                <th className="py-3 px-3">Bác sĩ &amp; Chuyên khoa</th>
                <th className="py-3 px-3">Ngày / Loại ca / Giờ</th>
                <th className="py-3 px-3">Phòng trực</th>
                <th className="py-3 px-3 text-center">Định mức BN</th>
                <th className="py-3 px-3">Trạng thái (Đổi nhanh)</th>
                <th className="py-3 px-3 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredSchedules.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Không tìm thấy lịch trực nào khớp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredSchedules.map((sch) => {
                  const pct =
                    sch.maxPatients > 0
                      ? Math.min(100, (sch.currentPatients / sch.maxPatients) * 100)
                      : 0;
                  return (
                    <tr key={sch.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 text-sm">{sch.doctorName}</div>
                        <div className="text-xs text-teal-700 font-medium">{sch.departmentName}</div>
                        {sch.note && (
                          <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                            {sch.note}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono font-bold text-slate-800">{sch.date}</div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          <span className="font-semibold text-teal-700">{sch.shiftType}</span> ·{' '}
                          <span className="font-mono">{sch.timeSlot}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-medium">
                        {sch.room}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="font-mono tabular-nums font-bold text-slate-800">
                          {sch.currentPatients} / {sch.maxPatients}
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
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={sch.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as ScheduleShiftStatus;
                            onConfirm(
                              'Xác nhận đổi trạng thái ca trực',
                              `Bạn có chắc chắn muốn chuyển trạng thái ca trực (${sch.doctorName} · ${sch.timeSlot}) sang "${nextStatus}" không?`,
                              async () => {
                                await updateSchedule({ ...sch, status: nextStatus });
                                onNotify(
                                  `Đã đổi trạng thái ca trực (${sch.doctorName}) sang "${nextStatus}".`,
                                  'success'
                                );
                              }
                            );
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
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex justify-center items-center gap-1 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              if (onViewScheduleDetail) {
                                onViewScheduleDetail(sch.id);
                              } else {
                                setViewedSchedule(sch);
                              }
                            }}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 hover:border-teal-200 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            title="Mở trang chi tiết ca trực"
                          >
                            <Eye size={13} />
                            <span>Xem chi tiết</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditClick(sch)}
                            className="p-2 text-teal-700 hover:bg-teal-50 rounded-lg cursor-pointer transition-colors"
                            title="Chỉnh sửa ca trực"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onConfirm(
                                'Xác nhận xóa ca trực',
                                `Bạn có chắc chắn muốn xóa ca trực ${sch.shiftType} (${sch.timeSlot}) ngày ${sch.date} của ${sch.doctorName}?`,
                                async () => {
                                  await deleteSchedule(sch.id);
                                  if (editingSch?.id === sch.id) {
                                    clearForm();
                                    setShowFormModal(false);
                                  }
                                  onNotify('Đã xóa lịch trực & ca trực thành công.', 'success');
                                }
                              );
                            }}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                            title="Xóa ca trực"
                          >
                            <Trash2 size={14} />
                          </button>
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

      {/* Create / Edit Shift Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-2xl p-6 text-left space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CalendarClock size={18} className="text-teal-700" />
                <h3 className="text-base font-extrabold text-slate-900">
                  {editingSch ? 'Cập Nhật Chi Tiết Ca Trực' : 'Phân Công Ca Trực Mới'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearForm();
                  setShowFormModal(false);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSchedule} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Bác sĩ trực chuyên môn *</label>
                <select
                  required
                  value={schDoctorId}
                  onChange={(e) => handleDoctorChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-teal-600 min-h-[40px]"
                >
                  <option value="">-- Chọn bác sĩ --</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.workStatus || 'Đang làm việc'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Chuyên khoa phụ trách</label>
                <select
                  value={schDeptId}
                  onChange={(e) => setSchDeptId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-teal-600 min-h-[40px]"
                >
                  <option value="">-- Tự động theo bác sĩ --</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">Ngày trực *</label>
                  <input
                    type="date"
                    required
                    value={schDate}
                    onChange={(e) => setSchDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-teal-600 min-h-[40px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">Loại ca trực *</label>
                  <select
                    value={schShiftType}
                    onChange={(e) => setSchShiftType(e.target.value as ScheduleShiftType)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-teal-600 min-h-[40px]"
                  >
                    {SHIFT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 block">Khung giờ ca trực *</label>
                  <button
                    type="button"
                    onClick={() => setIsCustomSlot((v) => !v)}
                    className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                  >
                    {isCustomSlot ? 'Chọn khung giờ mẫu' : 'Nhập giờ tùy chỉnh'}
                  </button>
                </div>
                {isCustomSlot ? (
                  <input
                    type="text"
                    required
                    placeholder="VD: 18:00-06:00 hoặc 07:00-11:30"
                    value={customTimeSlot}
                    onChange={(e) => setCustomTimeSlot(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono focus:outline-none focus:border-teal-600 min-h-[40px]"
                  />
                ) : (
                  <select
                    required
                    value={schTimeSlot}
                    onChange={(e) => setSchTimeSlot(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white font-mono focus:outline-none focus:border-teal-600 min-h-[40px]"
                  >
                    {PRESET_SLOTS.map((slot) => (
                      <option key={slot.value} value={slot.value}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">Phòng / Khu vực trực *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Phòng Khám 101"
                    value={schRoom}
                    onChange={(e) => setSchRoom(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-teal-600 min-h-[40px]"
                  />
                  {(() => {
                    const effectiveDeptId =
                      schDeptId || doctors.find((d) => d.id === schDoctorId)?.specialtyId || '';
                    const dept = departments.find((d) => d.id === effectiveDeptId);
                    const deptRooms = dept && Array.isArray(dept.rooms)
                      ? dept.rooms
                      : SEED_DEPARTMENTS.find((d) => d.id === effectiveDeptId)?.rooms || [];
                    if (deptRooms.length === 0) return null;
                    return (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {deptRooms.map((rm) => (
                          <button
                            key={rm}
                            type="button"
                            onClick={() => setSchRoom(rm)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                              schRoom === rm
                                ? 'bg-teal-600 text-white border-teal-600'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-teal-400'
                            }`}
                          >
                            {rm}
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">Định mức BN tối đa *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={50}
                    value={schMaxPatients}
                    onChange={(e) => setSchMaxPatients(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono focus:outline-none focus:border-teal-600 min-h-[40px]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Trạng thái ca trực</label>
                <select
                  value={schStatus}
                  onChange={(e) => setSchStatus(e.target.value as ScheduleShiftStatus)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white font-semibold focus:outline-none focus:border-teal-600 min-h-[40px]"
                >
                  {SHIFT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Ghi chú nhiệm vụ ca trực</label>
                <textarea
                  rows={2}
                  placeholder="VD: Trực cấp cứu nội, hội chẩn chuyên khoa hoặc khám BHYT..."
                  value={schNote}
                  onChange={(e) => setSchNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-teal-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    clearForm();
                    setShowFormModal(false);
                  }}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  id="sch-save-btn"
                  type="submit"
                  className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <Plus size={15} />
                  <span>{editingSch ? 'Lưu Cập Nhật Ca Trực' : 'Khởi Tạo Ca Trực'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Detail Modal */}
      {viewedSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-4xl rounded-2xl p-6 text-left space-y-5 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-mono font-bold text-teal-700 uppercase">
                  Mã ca trực: {viewedSchedule.id}
                </span>
                <h4 className="text-base font-extrabold text-slate-900 mt-0.5">
                  Chi Tiết Ca Trực: {viewedSchedule.doctorName}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setViewedSchedule(null)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                aria-label="Đóng chi tiết ca trực"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="text-slate-500 flex items-center gap-1.5">
                  <Clock size={13} className="text-teal-700" />
                  <span>Thời gian &amp; Loại ca</span>
                </div>
                <div className="font-bold text-slate-900">
                  {viewedSchedule.shiftType || 'Ca sáng'} · {viewedSchedule.timeSlot}
                </div>
                <div className="font-mono text-slate-600">{viewedSchedule.date}</div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="text-slate-500 flex items-center gap-1.5">
                  <MapPin size={13} className="text-teal-700" />
                  <span>Khoa &amp; Phòng trực</span>
                </div>
                <div className="font-bold text-slate-900">{viewedSchedule.departmentName}</div>
                <div className="text-slate-600">{viewedSchedule.room}</div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="text-slate-500 flex items-center gap-1.5">
                  <Users size={13} className="text-teal-700" />
                  <span>Định mức tiếp nhận</span>
                </div>
                <div className="font-mono font-bold text-slate-900">
                  {viewedSchedule.currentPatients} / {viewedSchedule.maxPatients} bệnh nhân
                </div>
                <div className="font-semibold text-teal-700">{viewedSchedule.status}</div>
              </div>
            </div>

            {viewedSchedule.note && (
              <div className="p-3.5 bg-teal-50/50 border border-teal-200 rounded-xl text-xs text-slate-700">
                <strong className="text-teal-800">Ghi chú nhiệm vụ:</strong> {viewedSchedule.note}
              </div>
            )}

            <div className="space-y-2.5">
              <h5 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                Danh sách bệnh nhân hẹn trong ngày / ca trực này
              </h5>
              {(() => {
                const matched = getMatchedBookingsForSchedule(viewedSchedule);
                if (matched.length === 0) {
                  return (
                    <div className="p-6 text-center bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
                      Chưa có bệnh nhân đặt lịch trực tiếp vào ca này.
                    </div>
                  );
                }
                return (
                  <div className="border border-slate-200 rounded-xl overflow-y-auto max-h-[280px] custom-scrollbar-panel">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
                        <tr>
                          <th className="py-2.5 px-3">Mã phiếu</th>
                          <th className="py-2.5 px-3">Bệnh nhân</th>
                          <th className="py-2.5 px-3">Giờ hẹn</th>
                          <th className="py-2.5 px-3">Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {matched.map((b) => (
                          <tr key={b.id}>
                            <td className="py-2.5 px-3 font-mono font-bold text-teal-700">{b.id}</td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-900">{b.patientName}</div>
                              <div className="text-[11px] text-slate-500">{b.patientPhone}</div>
                            </td>
                            <td className="py-2.5 px-3 font-mono">{b.appointmentTime}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-700">{b.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  handleEditClick(viewedSchedule);
                  setViewedSchedule(null);
                }}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Chỉnh sửa ca này
              </button>
              <button
                type="button"
                onClick={() => setViewedSchedule(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
