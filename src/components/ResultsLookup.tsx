/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import QRCode from 'qrcode';
import {
  FileSearch,
  Search,
  AlertTriangle,
  CalendarCheck,
  Clock,
  Stethoscope,
  MapPin,
  User,
  CheckCircle2,
  XCircle,
  Printer,
  QrCode,
} from 'lucide-react';
import { Booking } from '../types';
import { useApp } from '../context/AppContext';

function formatSafeDate(dateStr?: string): string {
  if (!dateStr) return 'Chưa cập nhật';
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? dateStr : parsed.toLocaleDateString('vi-VN');
}

function getStatusMeta(status: Booking['status']): {
  label: string;
  badgeClass: string;
  description: string;
} {
  switch (status) {
    case 'Pending':
      return {
        label: 'Chờ duyệt lịch hẹn',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        description: 'Phiếu đăng ký đang chờ bộ phận lễ tân xác nhận khung giờ tiếp đón.',
      };
    case 'Confirmed':
      return {
        label: 'Đã xác nhận lịch hẹn',
        badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
        description: 'Lịch hẹn đã được duyệt. Vui lòng có mặt trước giờ hẹn 15 phút để check-in tại quầy.',
      };
    case 'Checked-In':
      return {
        label: 'Đã Check-In tại quầy',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        description: 'Bạn đã làm thủ tục tiếp đón. Vui lòng di chuyển tới phòng khám theo số thứ tự.',
      };
    case 'Completed':
      return {
        label: 'Đã hoàn tất tiếp đón',
        badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
        description: 'Phiếu đăng ký lịch hẹn này đã hoàn tất quy trình tiếp đón tại bệnh viện.',
      };
    case 'Cancelled':
      return {
        label: 'Đã hủy lịch hẹn',
        badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
        description: 'Lịch hẹn này đã được hủy và giải phóng chỗ trống trên hệ thống.',
      };
    default:
      return {
        label: status,
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        description: '',
      };
  }
}

export default function ResultsLookup() {
  const { bookings, doctors, schedules } = useApp();
  const [query, setQuery] = useState('');
  const [matchedBookings, setMatchedBookings] = useState<Booking[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [errorText, setErrorText] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');

  const quickExamples = useMemo(() => {
    const activeSamples = bookings.filter((b) => b.status !== 'Cancelled').slice(0, 2);
    return activeSamples.length > 0 ? activeSamples : bookings.slice(0, 2);
  }, [bookings]);

  const executeLookup = (rawTerm: string) => {
    setErrorText('');
    setMatchedBookings([]);
    setSelectedBooking(null);

    const term = rawTerm.trim().toUpperCase();
    if (!term) return;

    const matches = bookings.filter(
      (b) =>
        b.id.toUpperCase() === term ||
        b.patientPhone.toUpperCase() === term ||
        (b.cccd && b.cccd.toUpperCase() === term) ||
        (b.insuranceCode && b.insuranceCode.toUpperCase() === term)
    );

    if (matches.length > 0) {
      const sorted = [...matches].sort((a, b) =>
        b.appointmentDate.localeCompare(a.appointmentDate)
      );
      setMatchedBookings(sorted);
      setSelectedBooking(sorted[0]);
      return;
    }

    setErrorText(
      'Không tìm thấy phiếu đăng ký lịch hẹn tương ứng. Vui lòng kiểm tra lại Mã phiếu khám (VD: DK-...), Số điện thoại, Số CCCD/Hộ chiếu hoặc Mã thẻ BHYT.'
    );
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    executeLookup(query);
  };

  const handleQuickLookup = (sample: Booking) => {
    setQuery(sample.id);
    executeLookup(sample.id);
  };

  useEffect(() => {
    if (!selectedBooking) {
      setQrDataUrl('');
      return;
    }
    const payload = JSON.stringify({
      type: 'TN_HOSPITAL_CHECKIN',
      bookingId: selectedBooking.id,
      queueNumber: selectedBooking.queueNumber || '',
      date: selectedBooking.appointmentDate,
      time: selectedBooking.appointmentTime,
    });
    QRCode.toDataURL(payload, {
      width: 180,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [selectedBooking]);

  const selectedRoom = useMemo(() => {
    if (!selectedBooking) return 'Quầy tiếp đón chuyên khoa';
    if (selectedBooking.scheduleId) {
      const sch = schedules.find((s) => s.id === selectedBooking.scheduleId);
      if (sch?.room) return sch.room;
    }
    if (selectedBooking.doctorId) {
      const doc = doctors.find((d) => d.id === selectedBooking.doctorId);
      if (doc?.room) return doc.room;
    }
    return 'Khu vực phòng khám theo chuyên khoa';
  }, [selectedBooking, schedules, doctors]);

  const statusMeta = selectedBooking ? getStatusMeta(selectedBooking.status) : null;

  return (
    <section id="tra-cuu" className="py-16 md:py-20 bg-gray-50/50">
      <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Header info */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
          <span className="text-xs font-bold text-teal-700 uppercase tracking-widest block">
            Hệ Thống Đặt Hẹn Trực Tuyến
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Tra Cứu Lịch Hẹn &amp; Phiếu Đăng Ký Khám
          </h2>
          <p className="text-xs md:text-sm text-slate-500 leading-relaxed">
            Kiểm tra trạng thái duyệt lịch hẹn, số thứ tự tiếp đón, phòng khám, bác sĩ phụ trách và mã QR check-in nhanh tại quầy lễ tân.
          </p>
        </div>

        {/* Search Bar Widget */}
        <div className="max-w-2xl mx-auto bg-white p-6 rounded-3xl border border-gray-200 shadow-sm space-y-4 mb-10">
          <p className="text-xs text-gray-500 leading-relaxed text-left">
            Vui lòng nhập <strong>Mã phiếu khám (DK-...)</strong>, <strong>Số điện thoại</strong>, <strong>Số CCCD / Hộ chiếu</strong> hoặc <strong>Mã thẻ BHYT</strong> đã dùng khi đăng ký:
          </p>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                id="lookup-query-input"
                type="text"
                placeholder="Nhập mã DK-..., SĐT, CCCD hoặc mã BHYT..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-xs text-gray-700 font-sans focus:outline-none focus:border-teal-500 uppercase min-h-11"
              />
            </div>
            <button
              id="lookup-search-btn"
              type="submit"
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-5 py-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <FileSearch size={15} />
              <span>Tra Cứu Lịch Hẹn</span>
            </button>
          </form>

          {quickExamples.length > 0 && (
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-left justify-start">
              <span className="text-[11px] text-slate-500 font-medium">Tra cứu nhanh phiếu gần đây:</span>
              {quickExamples.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleQuickLookup(sample)}
                  className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 rounded-lg text-[11px] font-bold tracking-wide transition-colors cursor-pointer"
                >
                  {sample.id} · {sample.patientName}
                </button>
              ))}
            </div>
          )}

          {errorText && (
            <div className="p-3 bg-red-50 text-red-700 text-[11px] rounded-lg border border-red-100 text-left flex gap-1.5 items-start">
              <AlertTriangle size={15} className="shrink-0 mt-0.5 text-red-500" />
              <span>{errorText}</span>
            </div>
          )}
        </div>

        {/* Multiple matching bookings selector if searching by Phone/CCCD/BHYT */}
        {matchedBookings.length > 1 && (
          <div className="max-w-4xl mx-auto mb-6 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm text-left">
            <p className="text-xs font-bold text-slate-700 mb-2.5">
              Tìm thấy {matchedBookings.length} phiếu đăng ký khớp thông tin. Chọn phiếu để xem chi tiết:
            </p>
            <div className="flex flex-wrap gap-2">
              {matchedBookings.map((b) => {
                const isActive = selectedBooking?.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBooking(b)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-left ${
                      isActive
                        ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-mono font-bold block">{b.id}</span>
                    <span className={`text-[11px] ${isActive ? 'text-teal-100' : 'text-slate-500'}`}>
                      {b.appointmentDate} · {b.appointmentTime} · {b.departmentName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Appointment Slip Display Sheet */}
        <AnimatePresence>
          {selectedBooking && statusMeta && (
            <motion.div
              id="appointment-lookup-sheet"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="max-w-4xl mx-auto bg-white border border-gray-200 shadow-xl rounded-3xl overflow-hidden text-left"
            >
              {/* Slip Header */}
              <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <CalendarCheck size={20} className="text-emerald-300" />
                    <span className="text-[11px] font-bold tracking-widest uppercase text-emerald-300">
                      Phiếu Đăng Ký Khám Bệnh Trực Tuyến
                    </span>
                  </div>
                  <h3 className="text-lg md:text-xl font-extrabold tracking-tight">
                    Bệnh Viện Đa Khoa Thủy Nguyên Hải Phòng
                  </h3>
                </div>
                <div className="text-left md:text-right text-xs md:text-sm font-mono bg-white/10 px-4 py-2.5 rounded-xl backdrop-blur-sm self-stretch md:self-auto border border-white/10">
                  <p className="text-[10px] text-teal-200 uppercase font-bold tracking-wide">Mã phiếu hẹn</p>
                  <strong className="text-emerald-300 text-base">{selectedBooking.id}</strong>
                </div>
              </div>

              {/* Status & Queue Banner */}
              <div className="p-6 md:px-8 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-extrabold ${statusMeta.badgeClass}`}
                  >
                    {selectedBooking.status === 'Cancelled' ? (
                      <XCircle size={14} />
                    ) : (
                      <CheckCircle2 size={14} />
                    )}
                    <span>{statusMeta.label}</span>
                  </span>
                  <p className="text-xs text-slate-600">{statusMeta.description}</p>
                </div>

                <div className="bg-white border border-teal-200 rounded-2xl px-5 py-3 text-center shrink-0 shadow-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Số thứ tự tiếp đón
                  </span>
                  <strong className="text-2xl font-mono font-black text-teal-700">
                    {selectedBooking.queueNumber || 'Đang cấp'}
                  </strong>
                </div>
              </div>

              {/* Main Info + Check-in QR */}
              <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-8 space-y-5">
                  {/* Patient Info */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Họ và tên</span>
                      <p className="text-xs md:text-sm font-bold text-slate-900 mt-0.5">
                        {selectedBooking.patientName}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Số điện thoại</span>
                      <p className="text-xs md:text-sm font-mono font-bold text-slate-800 mt-0.5">
                        {selectedBooking.patientPhone}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Ngày sinh / Giới tính</span>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">
                        {formatSafeDate(selectedBooking.dob)} · {selectedBooking.gender}
                      </p>
                    </div>
                    {selectedBooking.cccd && (
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">CCCD / Hộ chiếu</span>
                        <p className="text-xs font-mono font-bold text-slate-700 mt-0.5">
                          {selectedBooking.cccd}
                        </p>
                      </div>
                    )}
                    {selectedBooking.insuranceCode && (
                      <div className="col-span-2">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Mã thẻ BHYT</span>
                        <p className="text-xs font-mono font-bold text-teal-700 mt-0.5">
                          {selectedBooking.insuranceCode}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Appointment Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl border border-slate-200 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <Stethoscope size={12} className="text-teal-600" />
                        <span>Chuyên khoa &amp; Bác sĩ</span>
                      </span>
                      <p className="text-sm font-extrabold text-slate-900">
                        {selectedBooking.departmentName}
                      </p>
                      <p className="text-xs font-semibold text-teal-700">
                        {selectedBooking.doctorName}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl border border-slate-200 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <Clock size={12} className="text-teal-600" />
                        <span>Thời gian &amp; Phòng khám</span>
                      </span>
                      <p className="text-sm font-extrabold text-slate-900 font-mono">
                        {selectedBooking.appointmentTime} · {formatSafeDate(selectedBooking.appointmentDate)}
                      </p>
                      <p className="text-xs text-slate-600 flex items-center gap-1">
                        <MapPin size={12} className="text-slate-400 shrink-0" />
                        <span>{selectedRoom}</span>
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
                    <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1 mb-1">
                      <User size={12} className="text-teal-600" />
                      <span>Lý do đăng ký / Triệu chứng khai báo ban đầu</span>
                    </span>
                    <p className="text-slate-700 leading-relaxed">
                      {selectedBooking.reason || 'Khám sức khỏe theo chuyên khoa đã chọn.'}
                    </p>
                  </div>
                </div>

                {/* Check-in QR Code Box */}
                <div className="md:col-span-4 bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col items-center text-center space-y-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-800">
                    <QrCode size={14} className="text-teal-600" />
                    <span>Mã QR Check-in Quầy Lễ Tân</span>
                  </span>
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR Check-in ${selectedBooking.id}`}
                      className="w-40 h-40 rounded-xl border border-slate-200 bg-white p-2"
                    />
                  ) : (
                    <div className="w-40 h-40 rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-[11px] text-slate-400">
                      Đang tạo mã QR...
                    </div>
                  )}
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Xuất trình mã QR hoặc mã phiếu <strong className="font-mono text-slate-700">{selectedBooking.id}</strong> tại quầy lễ tân khi đến bệnh viện.
                  </p>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="print:hidden w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Printer size={14} />
                    <span>In phiếu hẹn khám</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
