/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Search,
  UserSearch,
  Eye,
  UserPlus,
  Printer,
  X,
  RotateCcw,
  Calendar,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Booking } from '../types';

export interface PatientPresetData {
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  dob?: string;
  gender?: 'Nam' | 'Nữ' | 'Khác';
  cccd?: string;
  insuranceCode?: string;
}

interface UnifiedPatientProfile {
  key: string;
  fullName: string;
  phone: string;
  email: string;
  dob: string;
  gender: 'Nam' | 'Nữ' | 'Khác';
  cccd: string;
  insuranceCode: string;
  address: string;
  hasAccount: boolean;
  accountStatus?: 'Active' | 'Locked';
  bookings: Booking[];
  completedCount: number;
  activeCount: number;
  lastVisitDate: string;
  lastDepartmentName: string;
  lastDoctorName: string;
}

interface PatientSearchPanelProps {
  title?: string;
  subtitle?: string;
  restrictToDoctor?: {
    doctorIds: string[];
    doctorNames: string[];
  };
  onCreateBookingForPatient?: (patient: PatientPresetData) => void;
  onPrintSlip?: (booking: Booking) => void;
}

function getBookingStatusBadge(status: Booking['status']) {
  switch (status) {
    case 'Pending':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] bg-amber-50 text-amber-800 font-bold border border-amber-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
          <span>Chờ duyệt</span>
        </span>
      );
    case 'Confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] bg-indigo-50 text-indigo-800 font-bold border border-indigo-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
          <span>Đã xác nhận</span>
        </span>
      );
    case 'Checked-In':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] bg-sky-50 text-sky-800 font-bold border border-sky-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
          <span>Đã Check-In</span>
        </span>
      );
    case 'Completed':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
          <span>Hoàn thành</span>
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] bg-rose-50 text-rose-700 font-bold border border-rose-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
          <span>Đã hủy</span>
        </span>
      );
    default:
      return null;
  }
}

export default function PatientSearchPanel({
  title = 'Tra Cứu Tổng Quát Bệnh Nhân',
  subtitle = 'Xem hồ sơ hành chính tổng quát của từng bệnh nhân (họ tên, SĐT, CCCD, mã BHYT, số lần khám và lịch sử các lượt đã đến khám).',
  restrictToDoctor,
  onCreateBookingForPatient,
  onPrintSlip,
}: PatientSearchPanelProps) {
  const { accounts, bookings, departments } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | 'completed' | 'active' | 'bhyt'>('');

  const [selectedPatient, setSelectedPatient] = useState<UnifiedPatientProfile | null>(null);

  // Aggregate unified patient profiles from accounts (role === 'Patient') + bookings (including walk-ins)
  // When restrictToDoctor is supplied, ONLY include patients who booked (non-cancelled) or were examined by that doctor.
  const unifiedPatients = useMemo<UnifiedPatientProfile[]>(() => {
    const map = new Map<string, UnifiedPatientProfile>();

    const normalizePhone = (phone?: string) => (phone || '').replace(/\s+/g, '').trim();
    const normalizeText = (val?: string) => (val || '').trim().toLowerCase();

    const doctorIdSet = new Set(
      (restrictToDoctor?.doctorIds || []).map((id) => id.trim().toLowerCase()).filter(Boolean)
    );
    const doctorNameSet = new Set(
      (restrictToDoctor?.doctorNames || []).map((n) => n.trim().toLowerCase()).filter(Boolean)
    );

    const isBookingAllowedForDoctor = (b: Booking) => {
      if (!restrictToDoctor) return true;
      if (b.status === 'Cancelled') return false;
      if (b.doctorId) return doctorIdSet.has(b.doctorId.trim().toLowerCase());
      if (b.doctorName && doctorNameSet.has(b.doctorName.trim().toLowerCase())) return true;
      return false;
    };

    const patientAccounts = accounts.filter((acc) => acc.role === 'Patient');

    const findMatchingAccount = (b: Booking) => {
      if (b.patientAccountId) {
        const byId = patientAccounts.find((a) => a.id === b.patientAccountId);
        if (byId) return byId;
      }
      const bPhone = normalizePhone(b.patientPhone).toLowerCase();
      if (bPhone) {
        const byPhone = patientAccounts.find(
          (a) =>
            normalizePhone(a.phone).toLowerCase() === bPhone ||
            normalizePhone(a.username).toLowerCase() === bPhone
        );
        if (byPhone) return byPhone;
      }
      const bCccd = (b.cccd || '').trim().toUpperCase();
      if (bCccd) {
        const byCccd = patientAccounts.find(
          (a) => (a.cccd || '').trim().toUpperCase() === bCccd
        );
        if (byCccd) return byCccd;
      }
      return undefined;
    };

    const resolveKey = (
      accountId?: string,
      phone?: string,
      cccd?: string,
      name?: string,
      dob?: string
    ) => {
      if (accountId) return `acc:${accountId}`;
      const cleanCccd = (cccd || '').trim().toUpperCase();
      const cleanPhone = normalizePhone(phone);
      if (cleanPhone) return `phone:${cleanPhone}`;
      if (cleanCccd) return `cccd:${cleanCccd}`;
      return `name:${normalizeText(name)}|${(dob || '').trim()}`;
    };

    // Only pre-seed all registered Patient accounts when NOT restricted to a specific doctor
    if (!restrictToDoctor) {
      patientAccounts.forEach((acc) => {
        const phone = normalizePhone(acc.phone || acc.username);
        const key = resolveKey(acc.id, phone, acc.cccd, acc.fullName, acc.dob);
        map.set(key, {
          key,
          fullName: acc.fullName || 'Bệnh nhân',
          phone,
          email: acc.email || '',
          dob: acc.dob || '',
          gender: acc.gender || 'Nam',
          cccd: acc.cccd || '',
          insuranceCode: acc.insuranceCode || '',
          address: acc.address || '',
          hasAccount: true,
          accountStatus: acc.status,
          bookings: [],
          completedCount: 0,
          activeCount: 0,
          lastVisitDate: '',
          lastDepartmentName: '',
          lastDoctorName: '',
        });
      });
    }

    // Sort bookings newest first so the most recent info wins when merging
    const sortedBookings = [...bookings]
      .filter(isBookingAllowedForDoctor)
      .sort((a, b) =>
        `${b.appointmentDate} ${b.appointmentTime}`.localeCompare(
          `${a.appointmentDate} ${a.appointmentTime}`
        )
      );

    sortedBookings.forEach((b) => {
      const linkedAcc = findMatchingAccount(b);
      let matchedKey = resolveKey(
        linkedAcc?.id || b.patientAccountId,
        linkedAcc?.phone || b.patientPhone,
        linkedAcc?.cccd || b.cccd,
        b.patientName,
        b.dob
      );

      // Also match by phone or CCCD if already present in map under another key
      if (!map.has(matchedKey)) {
        const cleanPhone = normalizePhone(b.patientPhone);
        const cleanCccd = (b.cccd || '').trim().toUpperCase();
        const existingMatch = Array.from(map.values()).find(
          (p) =>
            (cleanPhone && p.phone && p.phone === cleanPhone) ||
            (cleanCccd && p.cccd && p.cccd.trim().toUpperCase() === cleanCccd)
        );
        if (existingMatch) matchedKey = existingMatch.key;
      }

      const existing = map.get(matchedKey);
      if (existing) {
        existing.bookings.push(b);
        if (!existing.fullName && b.patientName) existing.fullName = b.patientName;
        if (!existing.phone && b.patientPhone) existing.phone = normalizePhone(b.patientPhone);
        if (!existing.email && b.patientEmail) existing.email = b.patientEmail;
        if (!existing.dob && b.dob) existing.dob = b.dob;
        if (!existing.cccd && b.cccd) existing.cccd = b.cccd;
        if (!existing.insuranceCode && b.insuranceCode) existing.insuranceCode = b.insuranceCode;
        if (b.status === 'Completed') existing.completedCount += 1;
        if (b.status === 'Pending' || b.status === 'Confirmed' || b.status === 'Checked-In') {
          existing.activeCount += 1;
        }
        if (!existing.lastVisitDate) {
          existing.lastVisitDate = b.appointmentDate;
          existing.lastDepartmentName = b.departmentName;
          existing.lastDoctorName = b.doctorName;
        }
      } else {
        map.set(matchedKey, {
          key: matchedKey,
          fullName: linkedAcc?.fullName || b.patientName,
          phone: normalizePhone(linkedAcc?.phone || linkedAcc?.username || b.patientPhone),
          email: linkedAcc?.email || b.patientEmail || '',
          dob: linkedAcc?.dob || b.dob || '',
          gender: linkedAcc?.gender || b.gender || 'Nam',
          cccd: linkedAcc?.cccd || b.cccd || '',
          insuranceCode: linkedAcc?.insuranceCode || b.insuranceCode || '',
          address: linkedAcc?.address || '',
          hasAccount: Boolean(linkedAcc),
          accountStatus: linkedAcc?.status,
          bookings: [b],
          completedCount: b.status === 'Completed' ? 1 : 0,
          activeCount:
            b.status === 'Pending' || b.status === 'Confirmed' || b.status === 'Checked-In'
              ? 1
              : 0,
          lastVisitDate: b.appointmentDate,
          lastDepartmentName: b.departmentName,
          lastDoctorName: b.doctorName,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      if (b.lastVisitDate !== a.lastVisitDate) {
        return (b.lastVisitDate || '').localeCompare(a.lastVisitDate || '');
      }
      return a.fullName.localeCompare(b.fullName, 'vi');
    });
  }, [accounts, bookings, restrictToDoctor]);

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedPatients.filter((p) => {
      if (genderFilter && p.gender !== genderFilter) return false;
      if (deptFilter) {
        const visitedDept = p.bookings.some(
          (b) => b.departmentId === deptFilter || b.departmentName === deptFilter
        );
        if (!visitedDept) return false;
      }
      if (statusFilter === 'completed' && p.completedCount === 0) return false;
      if (statusFilter === 'active' && p.activeCount === 0) return false;
      if (statusFilter === 'bhyt' && !p.insuranceCode) return false;

      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.cccd.toLowerCase().includes(q) ||
        p.insuranceCode.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.bookings.some((b) => b.id.toLowerCase().includes(q))
      );
    });
  }, [unifiedPatients, searchQuery, genderFilter, deptFilter, statusFilter]);

  const hasActiveFilter = Boolean(searchQuery || genderFilter || deptFilter || statusFilter);

  const summaryStats = useMemo(() => {
    return {
      total: filteredPatients.length,
      completedPatients: filteredPatients.filter((p) => p.completedCount > 0).length,
      activePatients: filteredPatients.filter((p) => p.activeCount > 0).length,
      withInsurance: filteredPatients.filter((p) => Boolean(p.insuranceCode)).length,
    };
  }, [filteredPatients]);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-5 text-left text-xs">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
            <UserSearch size={18} className="text-teal-600 shrink-0" />
            <span>
              {title} (<span className="tabular-nums">{filteredPatients.length}</span>)
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Tìm tên BN, SĐT, CCCD, BHYT, mã phiếu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3.5 py-2 border border-slate-200 bg-slate-50 focus:bg-white rounded-xl text-xs w-64 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700"
          >
            <option value="">Tất cả giới tính</option>
            <option value="Nam">Nam</option>
            <option value="Nữ">Nữ</option>
            <option value="Khác">Khác</option>
          </select>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700"
          >
            <option value="">Tất cả chuyên khoa</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700"
          >
            <option value="">Tất cả phân loại</option>
            <option value="completed">Đã từng khám xong</option>
            <option value="active">Đang có lịch hẹn / Chờ khám</option>
            <option value="bhyt">Có thẻ BHYT</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setGenderFilter('');
                setDeptFilter('');
                setStatusFilter('');
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Xóa lọc</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
          <span className="text-[11px] font-bold uppercase text-slate-500 block">
            Bệnh nhân tìm thấy
          </span>
          <strong className="text-lg font-extrabold text-slate-900 mt-0.5 block tabular-nums">
            {summaryStats.total} hồ sơ
          </strong>
        </div>
        <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl">
          <span className="text-[11px] font-bold uppercase text-emerald-700 block">
            Đã có lượt khám xong
          </span>
          <strong className="text-lg font-extrabold text-emerald-900 mt-0.5 block tabular-nums">
            {summaryStats.completedPatients} bệnh nhân
          </strong>
        </div>
        <div className="p-3.5 bg-sky-50/70 border border-sky-200 rounded-xl">
          <span className="text-[11px] font-bold uppercase text-sky-700 block">
            Đang hẹn / Chờ khám
          </span>
          <strong className="text-lg font-extrabold text-sky-900 mt-0.5 block tabular-nums">
            {summaryStats.activePatients} bệnh nhân
          </strong>
        </div>
        <div className="p-3.5 bg-teal-50/70 border border-teal-200 rounded-xl">
          <span className="text-[11px] font-bold uppercase text-teal-700 block">
            Có mã thẻ BHYT
          </span>
          <strong className="text-lg font-extrabold text-teal-900 mt-0.5 block tabular-nums">
            {summaryStats.withInsurance} bệnh nhân
          </strong>
        </div>
      </div>

      {/* Patient Directory Table */}
      <div className="border border-slate-200 rounded-xl overflow-x-auto overflow-y-auto max-h-[540px] custom-scrollbar-panel">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase border-b border-slate-200 sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
            <tr>
              <th className="py-3 px-3">Bệnh nhân</th>
              <th className="py-3 px-3">Định danh &amp; Liên hệ</th>
              <th className="py-3 px-3">Lịch sử khám</th>
              <th className="py-3 px-3">Khoa &amp; Bác sĩ gần nhất</th>
              <th className="py-3 px-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {filteredPatients.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-400 italic">
                  Không tìm thấy bệnh nhân phù hợp với tiêu chí tìm kiếm.
                </td>
              </tr>
            ) : (
              filteredPatients.map((p) => (
                <tr key={p.key} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 align-top">
                    <strong className="block text-sm font-bold text-slate-900">{p.fullName}</strong>
                    <span className="block text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      {p.gender}
                      {p.dob ? ` · NS: ${p.dob}` : ''}
                      {p.hasAccount ? ' · Có tài khoản' : ' · Tiếp đón tại quầy'}
                    </span>
                    {p.address && (
                      <span className="block text-[11px] text-slate-400 mt-0.5 truncate max-w-[220px]">
                        {p.address}
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 align-top">
                    <span className="font-mono font-bold text-slate-800 block tabular-nums">
                      {p.phone || 'Chưa có SĐT'}
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                      CCCD: {p.cccd || '—'} · BHYT: {p.insuranceCode || '—'}
                    </span>
                    {p.email && (
                      <span className="block text-[11px] text-slate-400 mt-0.5 truncate max-w-[220px]">
                        {p.email}
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 align-top tabular-nums">
                    <span className="font-bold text-slate-800 block">
                      {p.bookings.length} lượt khám ({p.completedCount} hoàn thành)
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      Gần nhất: {p.lastVisitDate || 'Chưa có lượt khám'}
                    </span>
                    {p.activeCount > 0 && (
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                        {p.activeCount} lịch đang chờ
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 align-top">
                    {p.lastDepartmentName ? (
                      <div className="space-y-0.5 max-w-[260px]">
                        <span className="font-bold text-teal-700 block">
                          {p.lastDepartmentName}
                        </span>
                        <span className="text-[11px] text-slate-600 block">
                          {p.lastDoctorName}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Chưa phát sinh lượt khám</span>
                    )}
                  </td>

                  <td className="py-3 px-3 align-top text-right">
                    <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setSelectedPatient(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 hover:border-teal-200 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                      >
                        <Eye size={12} />
                        <span>Hồ sơ &amp; Lịch sử</span>
                      </button>

                      {onCreateBookingForPatient && (
                        <button
                          type="button"
                          onClick={() =>
                            onCreateBookingForPatient({
                              patientName: p.fullName,
                              patientPhone: p.phone,
                              patientEmail: p.email,
                              dob: p.dob,
                              gender: p.gender,
                              cccd: p.cccd,
                              insuranceCode: p.insuranceCode,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] cursor-pointer whitespace-nowrap"
                        >
                          <UserPlus size={12} />
                          <span>Đăng ký khám</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* PATIENT PROFILE & HISTORY MODAL */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-5xl rounded-2xl p-6 text-left space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-start gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-extrabold text-base text-slate-900">
                  Hồ Sơ Bệnh Nhân: {selectedPatient.fullName}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {selectedPatient.gender} · Ngày sinh: {selectedPatient.dob || 'Chưa cập nhật'} ·{' '}
                  {selectedPatient.bookings.length} lượt khám ghi nhận
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Patient Demographic Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                  <Phone size={11} />
                  <span>Liên hệ</span>
                </span>
                <p className="font-mono font-bold text-slate-900 tabular-nums">
                  {selectedPatient.phone || 'Chưa có SĐT'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {selectedPatient.email || 'Chưa có email'}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                  <ShieldCheck size={11} />
                  <span>CCCD &amp; Bảo hiểm y tế</span>
                </span>
                <p className="font-mono font-semibold text-slate-800 tabular-nums">
                  CCCD: {selectedPatient.cccd || 'Chưa ghi nhận'}
                </p>
                <p className="font-mono text-[11px] text-teal-700 font-bold tabular-nums">
                  BHYT: {selectedPatient.insuranceCode || 'Không có BHYT'}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                  <Calendar size={11} />
                  <span>Tổng hợp khám bệnh</span>
                </span>
                <p className="font-bold text-slate-900 tabular-nums">
                  {selectedPatient.completedCount} lần hoàn thành · {selectedPatient.activeCount}{' '}
                  lịch đang chờ
                </p>
                <p className="text-[11px] text-slate-500">
                  {selectedPatient.address || (selectedPatient.hasAccount ? 'Tài khoản bệnh nhân' : 'Khách tiếp đón trực tiếp')}
                </p>
              </div>
            </div>

            {/* Chronological Bookings / Examinations */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h5 className="font-extrabold text-xs uppercase tracking-wider text-slate-700">
                  Lịch sử phiếu đăng ký khám ({selectedPatient.bookings.length})
                </h5>
                {onCreateBookingForPatient && (
                  <button
                    type="button"
                    onClick={() => {
                      const preset: PatientPresetData = {
                        patientName: selectedPatient.fullName,
                        patientPhone: selectedPatient.phone,
                        patientEmail: selectedPatient.email,
                        dob: selectedPatient.dob,
                        gender: selectedPatient.gender,
                        cccd: selectedPatient.cccd,
                        insuranceCode: selectedPatient.insuranceCode,
                      };
                      setSelectedPatient(null);
                      onCreateBookingForPatient(preset);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] cursor-pointer"
                  >
                    <UserPlus size={12} />
                    <span>Đăng ký khám mới</span>
                  </button>
                )}
              </div>

              {selectedPatient.bookings.length === 0 ? (
                <p className="text-center py-8 text-slate-400 italic border border-dashed border-slate-200 rounded-xl">
                  Bệnh nhân này chưa có phiếu đăng ký khám nào trên hệ thống.
                </p>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-y-auto max-h-[300px] custom-scrollbar-panel">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 text-[10px] font-bold uppercase border-b border-slate-200 sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
                      <tr>
                        <th className="py-2.5 px-3">Mã phiếu / Ngày</th>
                        <th className="py-2.5 px-3">Khoa &amp; Bác sĩ</th>
                        <th className="py-2.5 px-3">Lý do đăng ký</th>
                        <th className="py-2.5 px-3">Trạng thái</th>
                        <th className="py-2.5 px-3 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {selectedPatient.bookings.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 align-top tabular-nums">
                            <span className="font-mono font-bold text-teal-700 block">{b.id}</span>
                            <span className="text-[11px] text-slate-500">
                              {b.appointmentTime} · {b.appointmentDate}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <span className="font-bold text-slate-800 block">
                              {b.departmentName}
                            </span>
                            <span className="text-[11px] text-slate-500">{b.doctorName}</span>
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <span className="text-slate-600 block line-clamp-2">
                              {b.reason || 'Đăng ký khám chuyên khoa'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            {getBookingStatusBadge(b.status)}
                          </td>
                          <td className="py-2.5 px-3 align-top text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {onPrintSlip &&
                                (b.status === 'Confirmed' ||
                                  b.status === 'Checked-In' ||
                                  b.status === 'Completed') && (
                                  <button
                                    type="button"
                                    onClick={() => onPrintSlip(b)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] cursor-pointer"
                                  >
                                    <Printer size={11} />
                                    <span>In</span>
                                  </button>
                                )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-xs cursor-pointer"
              >
                Đóng hồ sơ
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
