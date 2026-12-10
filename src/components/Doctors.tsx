/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Doctor } from '../types';
import { Star, ArrowRight, Search, SlidersHorizontal, ArrowLeft, Briefcase, RotateCcw, CalendarClock, X, DoorOpen } from 'lucide-react';

interface DoctorsProps {
  onSelectDoctor: (doctorId: string, deptId: string) => void;
}

const STANDARD_POSITION_FILTERS = [
  {
    value: 'truong-khoa',
    label: 'Trưởng khoa',
    match: (title: string) =>
      title.toLowerCase().includes('trưởng khoa') && !title.toLowerCase().includes('phó trưởng khoa'),
  },
  {
    value: 'pho-truong-khoa',
    label: 'Phó Trưởng khoa',
    match: (title: string) => title.toLowerCase().includes('phó trưởng khoa'),
  },
  {
    value: 'pho-giao-su',
    label: 'Phó Giáo Sư / Cố vấn',
    match: (title: string) =>
      title.toLowerCase().includes('phó giáo sư') || title.toLowerCase().includes('cố vấn'),
  },
  {
    value: 'thay-thuoc-uu-tu',
    label: 'Thầy thuốc ưu tú',
    match: (title: string) => title.toLowerCase().includes('thầy thuốc ưu tú'),
  },
  {
    value: 'bs-cao-cap',
    label: 'Bác sĩ Cao cấp',
    match: (title: string) => title.toLowerCase().includes('cao cấp'),
  },
  {
    value: 'bsckii',
    label: 'Bác sĩ chuyên khoa II',
    match: (title: string) => title.toLowerCase().includes('chuyên khoa ii'),
  },
  {
    value: 'bscki',
    label: 'Bác sĩ chuyên khoa I',
    match: (title: string) => /chuyên khoa i(\b|$)/i.test(title),
  },
];

export default function Doctors({ onSelectDoctor }: DoctorsProps) {
  const { doctors, departments, schedules, siteContent } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedPosition, setSelectedPosition] = useState('');
  const [isViewingAll, setIsViewingAll] = useState(false);
  const [scheduleModalDoctor, setScheduleModalDoctor] = useState<Doctor | null>(null);

  // Build position options from standard hierarchy + any custom titles present in doctors list
  const positionOptions = useMemo(() => {
    const standardOpts = STANDARD_POSITION_FILTERS.filter((pos) =>
      doctors.some((doc) => pos.match(doc.title || ''))
    ).map((pos) => ({ value: pos.value, label: pos.label }));

    const unmatchedTitles = Array.from(
      new Set(
        doctors
          .map((doc) => (doc.title || '').trim())
          .filter(
            (title) =>
              title && !STANDARD_POSITION_FILTERS.some((pos) => pos.match(title))
          )
      )
    ).map((title) => ({ value: `custom:${title}`, label: title }));

    return [...standardOpts, ...unmatchedTitles];
  }, [doctors]);

  // Filter doctors based on name/code, department, and position
  const filtered = doctors.filter((doc) => {
    const keyword = searchTerm.trim().toLowerCase();
    const matchName =
      !keyword ||
      doc.name.toLowerCase().includes(keyword) ||
      (doc.doctorCode && doc.doctorCode.toLowerCase().includes(keyword));

    const docSpecialty = doc.specialtyId || '';
    const matchSpecialty = selectedSpecialty === '' || docSpecialty === selectedSpecialty;

    let matchPosition = true;
    if (selectedPosition !== '') {
      const title = doc.title || '';
      if (selectedPosition.startsWith('custom:')) {
        matchPosition = title.trim() === selectedPosition.slice(7);
      } else {
        const matchedCategory = STANDARD_POSITION_FILTERS.find(
          (pos) => pos.value === selectedPosition
        );
        matchPosition = matchedCategory ? matchedCategory.match(title) : true;
      }
    }

    return matchName && matchSpecialty && matchPosition;
  });

  const hasActiveFilter =
    searchTerm.trim() !== '' || selectedSpecialty !== '' || selectedPosition !== '';

  // Show all matches automatically when filters are active, otherwise respect isViewingAll
  const displayedDoctors = isViewingAll || hasActiveFilter ? filtered : filtered.slice(0, 4);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedSpecialty('');
    setSelectedPosition('');
  };

  return (
    <section id="bac-si" className="py-20 bg-gray-50/50">
      <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Section Heading info */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
          <span className="text-xs font-bold text-teal-700 uppercase tracking-widest block">
            {siteContent.intro.doctorSectionEyebrow}
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {siteContent.intro.doctorSectionTitle}
          </h2>
          <p className="text-xs md:text-sm text-slate-500 leading-relaxed">
            {siteContent.intro.doctorSectionDescription}
          </p>
        </div>

        {/* Viewing mode indicator / Breadcrumb */}
        {isViewingAll && !hasActiveFilter && (
          <div className="flex justify-between items-center mb-6 bg-white p-4.5 rounded-2xl border border-gray-200 shadow-sm flex-wrap gap-3 text-left">
            <div>
              <h3 className="text-xs md:text-sm font-extrabold text-teal-700 uppercase tracking-wider flex items-center gap-1.5">
                <span>Danh Sách Toàn Bộ Bác Sĩ</span>
                <span className="bg-teal-100 text-teal-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Tổng số: {filtered.length} bác sĩ
                </span>
              </h3>
              <p className="text-[11px] text-gray-400 mt-1">Đang hiển thị toàn bộ danh sách thầy thuốc tại bệnh viện</p>
            </div>
            <button
              id="back-to-home-docs-btn"
              type="button"
              onClick={() => setIsViewingAll(false)}
              className="px-4 py-2 border border-teal-200 hover:bg-teal-50/40 text-teal-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>Thu gọn danh sách</span>
            </button>
          </div>
        )}

        {/* Search & Filter controls layout */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4.5 mb-8 shadow-sm space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center">
            {/* Name / Code search input */}
            <div className="md:col-span-5 relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <Search size={16} />
              </span>
              <input
                type="text"
                id="doctor-search-input-name"
                placeholder="Tìm kiếm bác sĩ theo tên hoặc mã bác sĩ..."
                aria-label="Tìm kiếm bác sĩ theo tên hoặc mã bác sĩ"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50/50 hover:bg-gray-50 focus:bg-white border border-gray-200 focus:border-teal-500 rounded-xl text-xs transition-colors min-h-[42px]"
              />
            </div>

            {/* Department selection dropdown */}
            <div className="md:col-span-4 relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <SlidersHorizontal size={14} />
              </span>
              <select
                id="doctor-search-select-dept"
                aria-label="Lọc theo khoa chuyên môn"
                value={selectedSpecialty}
                onChange={(e) => setSelectedSpecialty(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50/50 hover:bg-gray-50 focus:bg-white border border-gray-200 focus:border-teal-500 rounded-xl text-xs transition-colors appearance-none cursor-pointer min-h-[42px]"
              >
                <option value="">Tất cả khoa chuyên môn</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Position / Title selection dropdown */}
            <div className="md:col-span-3 relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <Briefcase size={14} />
              </span>
              <select
                id="doctor-search-select-position"
                aria-label="Lọc theo chức vụ bác sĩ"
                value={selectedPosition}
                onChange={(e) => setSelectedPosition(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50/50 hover:bg-gray-50 focus:bg-white border border-gray-200 focus:border-teal-500 rounded-xl text-xs transition-colors appearance-none cursor-pointer min-h-[42px]"
              >
                <option value="">Tất cả chức vụ</option>
                {positionOptions.map((pos) => (
                  <option key={pos.value} value={pos.value}>
                    {pos.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasActiveFilter && (
            <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs flex-wrap gap-2">
              <span className="text-gray-500 font-medium">
                Tìm thấy <strong className="text-teal-700">{filtered.length}</strong> bác sĩ phù hợp với bộ lọc hiện tại
              </span>
              <button
                id="doctor-reset-filters-btn"
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>Xóa bộ lọc</span>
              </button>
            </div>
          )}
        </div>

        {/* Doctors Grid Cards layout */}
        {displayedDoctors.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center max-w-md mx-auto space-y-3 shadow-sm">
            <p className="text-sm font-bold text-gray-600">Không tìm thấy bác sĩ phù hợp</p>
            <p className="text-xs text-gray-400 leading-relaxed">
              Vui lòng đổi từ khóa tìm kiếm, khoa chuyên môn hoặc chức vụ khác.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-1.5 bg-teal-50 text-teal-700 text-[11px] font-bold rounded-lg hover:bg-teal-100/60 transition-all cursor-pointer"
            >
              Xóa bộ lọc tìm kiếm
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayedDoctors.map((doc) => {
              const workStatus = doc.workStatus || 'Đang làm việc';
              const isUnavailable =
                workStatus === 'Nghỉ phép' || workStatus === 'Tạm nghỉ' || workStatus === 'Đã nghỉ hưu';
              const statusTone =
                workStatus === 'Đang trống lịch'
                  ? 'text-emerald-700'
                  : workStatus === 'Đang làm việc'
                  ? 'text-teal-700'
                  : workStatus === 'Công tác'
                  ? 'text-sky-700'
                  : workStatus === 'Nghỉ phép' || workStatus === 'Tạm nghỉ'
                  ? 'text-amber-700'
                  : 'text-slate-500';

              return (
                <div
                  key={doc.id}
                  id={`doctor-card-${doc.id}`}
                  className="bg-white border border-gray-200 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:border-teal-200 flex flex-col justify-between group"
                >
                  <div>
                    {/* Doctor Image with scaling zoom on hover */}
                    <div className="relative aspect-square overflow-hidden bg-gray-100">
                      <img
                        src={doc.imageUrl}
                        alt={doc.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      />
                      {/* Overlay Specialty Badge */}
                      <div className="absolute bottom-3 left-3 flex flex-col gap-1 items-start">
                        <span className="px-2 py-0.5 bg-slate-900/80 backdrop-blur-sm rounded text-[8px] font-mono font-bold text-white tracking-widest uppercase mb-1">
                          Mã BS: {doc.doctorCode || doc.id}
                        </span>
                        <span className="px-2.5 py-1 bg-white/95 backdrop-blur-sm rounded-lg text-[10px] font-bold text-teal-700 shadow-sm uppercase tracking-wide">
                          {doc.specialtyName}
                        </span>
                      </div>
                    </div>

                    {/* Info Text Area */}
                    <div className="p-5 space-y-2 text-left">
                      <div className="flex justify-between items-start gap-1">
                        <div>
                          <h3 className="text-sm font-extrabold text-gray-800 leading-tight">
                            {doc.name}
                          </h3>
                          <p className="text-[11px] font-bold text-teal-600 uppercase tracking-wider mt-0.5">
                            {doc.title}
                          </p>
                        </div>
                        {/* Rating */}
                        <div className="flex items-center gap-0.5 bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0">
                          <Star size={10} className="fill-amber-500 text-amber-500" />
                          <span>{doc.rating}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] pt-1">
                        <span className="text-slate-500">{doc.room || 'Phòng khám'}</span>
                        <span className={`font-bold ${statusTone}`}>{workStatus}</span>
                      </div>

                      {(() => {
                        const docOpenShifts = schedules
                          .filter(
                            (s) =>
                              (s.doctorId === doc.id ||
                                s.doctorName.trim().toLowerCase() === doc.name.trim().toLowerCase()) &&
                              (s.status || 'Đang mở') === 'Đang mở' &&
                              s.currentPatients < s.maxPatients
                          )
                          .sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`));
                        const weeklyText =
                          doc.currentSchedule && doc.currentSchedule.length > 0
                            ? doc.currentSchedule.join(' · ')
                            : 'T2 · T3 · T4 · T5 · T6';
                        return (
                          <div className="p-2.5 rounded-xl bg-teal-50/60 border border-teal-100 space-y-1 text-[11px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-teal-800 inline-flex items-center gap-1">
                                <CalendarClock size={12} className="text-teal-600 shrink-0" />
                                <span>Lịch làm việc:</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setScheduleModalDoctor(doc)}
                                className="text-[10px] font-bold text-teal-700 hover:underline cursor-pointer shrink-0"
                              >
                                Xem chi tiết ({docOpenShifts.length} ca mở)
                              </button>
                            </div>
                            <p className="text-slate-600 font-medium">{weeklyText}</p>
                          </div>
                        );
                      })()}

                      <p className="text-xs text-gray-500 leading-relaxed pt-1 border-t border-gray-100 italic line-clamp-3">
                        "{doc.experience}"
                      </p>
                    </div>
                  </div>

                  {/* Directly book appointment with this doctor */}
                  <div className="p-5 pt-0">
                    <button
                      id={`doctor-book-btn-${doc.id}`}
                      type="button"
                      disabled={isUnavailable}
                      onClick={() => onSelectDoctor(doc.id, doc.specialtyId)}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                        isUnavailable
                          ? 'bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed'
                          : 'bg-teal-50 hover:bg-teal-600 text-teal-700 hover:text-white border border-teal-200 hover:border-teal-600 cursor-pointer group-hover:bg-teal-600 group-hover:text-white'
                      }`}
                    >
                      <span>{isUnavailable ? workStatus : 'Đặt Lịch Với Bác Sĩ'}</span>
                      {!isUnavailable && (
                        <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Walk to full overview link */}
        {!isViewingAll && !hasActiveFilter && filtered.length > 4 && (
          <div className="text-center mt-12">
            <button
              id="view-all-doctors-btn"
              type="button"
              onClick={() => setIsViewingAll(true)}
              className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-md hover:shadow-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Xem Tất Cả Bác Sĩ</span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}

        {/* Doctor Work Schedule Detail Modal */}
        {scheduleModalDoctor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[88vh] flex flex-col text-left">
              <div className="px-6 py-4 bg-gradient-to-r from-teal-700 to-emerald-700 text-white flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-teal-100 block">
                    Lịch Làm Việc &amp; Ca Khám Bác Sĩ
                  </span>
                  <h4 className="text-base font-extrabold">
                    {scheduleModalDoctor.name} ({scheduleModalDoctor.title})
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setScheduleModalDoctor(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Chuyên khoa</span>
                    <strong className="text-teal-800">{scheduleModalDoctor.specialtyName}</strong>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Phòng khám</span>
                    <strong className="text-slate-800 inline-flex items-center gap-1">
                      <DoorOpen size={12} className="text-teal-600" />
                      <span>{scheduleModalDoctor.room || 'Theo phân công'}</span>
                    </strong>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Lịch cố định tuần</span>
                    <strong className="text-slate-800">
                      {scheduleModalDoctor.currentSchedule?.length
                        ? scheduleModalDoctor.currentSchedule.join(' · ')
                        : 'T2 · T3 · T4 · T5 · T6'}
                    </strong>
                  </div>
                </div>

                {(() => {
                  const docShifts = schedules
                    .filter(
                      (s) =>
                        s.doctorId === scheduleModalDoctor.id ||
                        s.doctorName.trim().toLowerCase() ===
                          scheduleModalDoctor.name.trim().toLowerCase()
                    )
                    .sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`));
                  return (
                    <div className="space-y-2">
                      <h5 className="font-extrabold text-slate-800 uppercase tracking-wider text-[11px]">
                        Các ca trực &amp; khung giờ khám ({docShifts.length})
                      </h5>
                      {docShifts.length === 0 ? (
                        <p className="text-slate-500 italic p-4 bg-slate-50 rounded-xl border border-slate-200">
                          Bác sĩ khám theo lịch cố định hành chính trong tuần. Bạn có thể bấm Đặt lịch bên dưới để chọn khung giờ mong muốn.
                        </p>
                      ) : (
                        <div className="border border-slate-200 rounded-xl overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase border-b border-slate-200">
                              <tr>
                                <th className="py-2.5 px-3">Ngày khám</th>
                                <th className="py-2.5 px-3">Khung giờ</th>
                                <th className="py-2.5 px-3">Loại ca / Phòng</th>
                                <th className="py-2.5 px-3 text-center">Đã đặt</th>
                                <th className="py-2.5 px-3">Trạng thái</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {docShifts.map((sh) => {
                                const st =
                                  sh.status ||
                                  (sh.currentPatients >= sh.maxPatients ? 'Đã đầy' : 'Đang mở');
                                return (
                                  <tr key={sh.id} className="hover:bg-slate-50">
                                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{sh.date}</td>
                                    <td className="py-2.5 px-3 font-mono text-teal-700 font-semibold">{sh.timeSlot}</td>
                                    <td className="py-2.5 px-3 text-slate-600">
                                      {sh.shiftType || 'Ca khám'} · {sh.room || scheduleModalDoctor.room || 'PK'}
                                    </td>
                                    <td className="py-2.5 px-3 text-center font-mono font-bold">
                                      {sh.currentPatients}/{sh.maxPatients}
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                          st === 'Đang mở'
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                            : 'bg-slate-100 text-slate-600'
                                        }`}
                                      >
                                        {st}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setScheduleModalDoctor(null)}
                  className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = scheduleModalDoctor;
                    setScheduleModalDoctor(null);
                    onSelectDoctor(target.id, target.specialtyId);
                  }}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>Đặt lịch với bác sĩ này</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
