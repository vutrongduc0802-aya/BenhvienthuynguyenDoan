/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Booking, Doctor, Department, Medicine, UserAccount, PrescriptionItem, Schedule, NewsArticle, HospitalContact, PaymentBankConfig, SiteContentConfig } from '../types';
import { DEPARTMENTS, DOCTORS, NEWS_ARTICLES, INITIAL_MEDICINES } from '../data';
import { SEED_50_PATIENT_ACCOUNTS, SEED_50_BOOKINGS } from '../seedPatientsData';
import { collection, doc, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, increment, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { validateBhyt, validateCccd, validatePassword, validatePhone } from '../utils/validation';

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

export interface ToastNotification {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface UpdateOwnProfilePayload {
  fullName: string;
  phone: string;
  email?: string;
  dob?: string;
  gender?: 'Nam' | 'Nữ' | 'Khác';
  cccd?: string;
  insuranceCode?: string;
  address?: string;
  currentPassword?: string;
  newPassword?: string;
}

interface AppContextType {
  currentUser: UserAccount | null;
  bookings: Booking[];
  medicines: Medicine[];
  doctors: Doctor[];
  departments: Department[];
  accounts: UserAccount[];
  schedules: Schedule[];
  toast: ToastNotification | null;
  notify: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: () => void;
  login: (username: string, role: string, password?: string) => Promise<UserAccount>;
  logout: () => void;
  registerPatient: (
    username: string,
    fullName: string,
    phone: string,
    email: string,
    cccd?: string,
    gender?: 'Nam' | 'Nữ' | 'Khác',
    dob?: string,
    address?: string,
    password?: string,
    insuranceCode?: string
  ) => Promise<UserAccount>;
  updateOwnProfile: (payload: UpdateOwnProfilePayload) => Promise<UserAccount>;
  addBooking: (bookingData: Omit<Booking, 'id' | 'createdAt' | 'status' | 'paymentStatus' | 'queueNumber'>) => Booking;
  updateBooking: (bookingId: string, updatedFields: Partial<Booking>) => Promise<void>;
  updateBookingStatus: (bookingId: string, status: Booking['status']) => Promise<void>;
  checkInPatient: (bookingId: string, bookingOverride?: Booking) => Promise<Booking>;
  recordExamination: (bookingId: string, symptoms: string, diagnosis: string, note: string, items: PrescriptionItem[], images?: string[]) => Promise<void>;
  confirmPayment: (bookingId: string, method: Booking['paymentMethod'], amount: number) => Promise<void>;
  updateBookingPaymentAmount: (bookingId: string, amount: number) => Promise<void>;
  addDoctor: (doc: Omit<Doctor, 'id'>) => Promise<void>;
  updateDoctor: (doc: Doctor) => Promise<void>;
  deleteDoctor: (id: string) => Promise<void>;
  addMedicine: (med: Medicine) => Promise<void>;
  updateMedicine: (med: Medicine) => Promise<void>;
  deleteMedicine: (id: string) => Promise<void>;
  addUserAccount: (acc: Omit<UserAccount, 'id'>) => Promise<void>;
  updateUserAccount: (acc: UserAccount) => Promise<void>;
  deleteUserAccount: (id: string) => Promise<void>;
  addSchedule: (sch: Omit<Schedule, 'id'>) => Promise<void>;
  updateSchedule: (sch: Schedule) => Promise<void>;
  deleteSchedule: (id: string) => Promise<void>;
  newsArticles: NewsArticle[];
  likedNewsIds: string[];
  hospitalContact: HospitalContact;
  addNewsArticle: (news: NewsArticle) => Promise<void>;
  updateNewsArticle: (news: NewsArticle) => Promise<void>;
  deleteNewsArticle: (id: string) => Promise<void>;
  incrementNewsViews: (id: string) => Promise<void>;
  toggleNewsLike: (id: string) => Promise<boolean>;
  incrementNewsShares: (id: string) => Promise<void>;
  updateHospitalContact: (contact: HospitalContact) => Promise<void>;
  paymentQrCode: string;
  updatePaymentQrCode: (qr: string) => Promise<void>;
  paymentBankConfig: PaymentBankConfig;
  updatePaymentBankConfig: (config: PaymentBankConfig) => Promise<void>;
  siteContent: SiteContentConfig;
  updateSiteContent: (content: SiteContentConfig) => Promise<void>;
  adminUpdateMedicalRecord: (bookingId: string, symptoms: string, diagnosis: string, doctorNote: string, images?: string[]) => Promise<void>;
  adminDeleteMedicalRecord: (bookingId: string) => Promise<void>;
  updateDepartmentName: (id: string, newName: string) => Promise<void>;
  updateDepartment: (dept: Department) => Promise<void>;
  addDepartment: (dept: Omit<Department, 'id' | 'imageUrl'> & { id?: string; imageUrl?: string }) => Promise<void>;
  deleteDepartment: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const DEPARTMENT_INITIALS_MAP: Record<string, string> = {
  'noi-tong-hop': 'N',
  'ngoai-tong-hop': 'NG',
  'san-phu': 'S',
  'nhi-khoa': 'NH',
  'kham-benh': 'KB',
  'cap-cuu': 'CC',
  'rang-ham-mat': 'RHM',
  'noi-tim-mach-ho-hap': 'TM',
  'tai-mui-hong': 'TMH',
  'chan-doan-hinh-anh': 'HA',
  'xet-nghiem': 'XN',
  'khoa-mat': 'KM',
};

export const DEFAULT_PAYMENT_BANK_CONFIG: PaymentBankConfig = {
  mode: 'vietqr',
  bankBin: '970415',
  bankShortName: 'VietinBank',
  bankName: 'Ngân hàng TMCP Công Thương Việt Nam (VietinBank)',
  accountNumber: '1018594235489',
  accountName: 'BENH VIEN DA KHOA THUY NGUYEN',
  customImageUrl: '',
};

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  home: {
    heroSlides: [
      {
        id: 'slide-1',
        title: 'Chung Tay Vì Sức Khỏe Cộng Đồng',
        subtitle: 'BỆNH VIỆN ĐA KHOA THỦY NGUYÊN HẢI PHÒNG',
        description:
          'Nơi kết hợp hoàn hảo giữa đội ngũ chuyên gia giàu kinh nghiệm y đức và trang thiết bị hiện đại hàng đầu nhằm đem đến dịch vụ y tế an toàn, tận tâm nhất dành cho bạn.',
        image: 'https://images.unsplash.com/photo-1587351021355-a479a299d2f9?auto=format&fit=crop&q=80&w=1200',
        tag: 'Bệnh Viện Hạng I',
        ctaText: 'Đăng Ký Khám Bệnh',
        ctaTarget: 'dat-lich',
        secondaryText: 'Khám phá Đội Ngũ Bác Sĩ',
        secondaryTarget: 'bac-si',
      },
      {
        id: 'slide-2',
        title: 'Đội Ngũ Bác Sĩ Chuyên Khoa Đầu Ngành',
        subtitle: 'TẬN TÂM - SÁNG TẠO - CHUYÊN NGHIỆP',
        description:
          'Các Thầy thuốc ưu tú, Thạc sĩ, Bác sĩ chuyên khoa giàu kinh nghiệm, không ngừng nghiên cứu khoa học để mang lại tỷ lệ hồi phục và sự hài lòng tuyệt đối của người bệnh.',
        image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=1200',
        tag: 'Đội Ngũ Chuyên Gia',
        ctaText: 'Đặt Lịch Hẹn Ngay',
        ctaTarget: 'dat-lich',
        secondaryText: 'Chuyên Khoa Điển Hình',
        secondaryTarget: 'khoa-phong',
      },
      {
        id: 'slide-3',
        title: 'Hạ Tầng Hiện Đại - Đột Phá Chuyển Đổi Số',
        subtitle: 'TIÊN PHONG ĐĂNG KÝ VÀ TIẾP ĐÓN TRỰC TUYẾN',
        description:
          'Chủ động chọn chuyên khoa, bác sĩ và khung giờ khám phù hợp. Tra cứu thông tin phiếu hẹn, số thứ tự và check-in nhanh chóng qua mã QR tại quầy tiếp đón.',
        image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=1200',
        tag: 'Hạ Tầng Số Hóa',
        ctaText: 'Tra Cứu Lịch Hẹn Khám',
        ctaTarget: 'tra-cuu',
        secondaryText: 'Xem Tin Tức Y Học',
        secondaryTarget: 'tin-tuc',
      },
    ],
    trustStats: [
      { id: 'ts-1', number: '550+', label: 'Giường bệnh thực kê' },
      { id: 'ts-2', number: '320+', label: 'Y bác sĩ & điều dưỡng' },
      { id: 'ts-3', number: '25+', label: 'Chuyên khoa lâm sàng' },
      { id: 'ts-4', number: '24/7', label: 'Thường trực cấp cứu' },
    ],
    quickAccessEyebrow: 'Dịch Vụ Y Tế Trực Tuyến',
    quickAccessTitle: 'Truy Cập Nhanh Các Chuyên Mục',
    quickAccessDescription:
      'Lựa chọn chuyên mục phù hợp để tìm hiểu thông tin bệnh viện, đăng ký lịch khám bệnh, tra cứu phiếu hẹn hoặc cập nhật tin tức y khoa.',
    quickPages: [
      {
        id: 'gioi-thieu',
        step: '01',
        title: 'Giới Thiệu Bệnh Viện',
        desc: 'Tổng quan chặng đường phát triển, khoa phòng chuyên môn và đội ngũ y bác sĩ.',
        cta: 'Xem Giới Thiệu',
      },
      {
        id: 'dat-lich',
        step: '02',
        title: 'Đăng Ký Lịch Khám',
        desc: 'Đặt hẹn khám trực tuyến nhanh gọn, chủ động chọn chuyên khoa, bác sĩ và khung giờ.',
        cta: 'Đăng Ký Ngay',
      },
      {
        id: 'tra-cuu',
        step: '03',
        title: 'Tra Cứu Lịch Hẹn',
        desc: 'Kiểm tra trạng thái duyệt phiếu, số thứ tự tiếp đón, phòng khám và giờ hẹn trực tuyến.',
        cta: 'Tra Cứu Phiếu Hẹn',
      },
      {
        id: 'tin-tuc',
        step: '04',
        title: 'Tin Tức & Sức Khỏe',
        desc: 'Cập nhật hoạt động bệnh viện, thông báo BHYT và cẩm nang y học cộng đồng.',
        cta: 'Đọc Tin Tức',
      },
    ],
  },
  intro: {
    bannerEyebrow: 'Bệnh Viện Đa Khoa Thủy Nguyên Hải Phòng',
    bannerTitle: 'Giới Thiệu Tổng Quan & Đội Ngũ',
    bannerDescription:
      'Hơn nửa thế kỷ đồng hành vì sức khỏe nhân dân, quy tụ hệ thống khoa phòng đồng bộ cùng đội ngũ y bác sĩ chuyên khoa tận tâm.',
    supportCards: [
      {
        id: 'sc-1',
        title: 'Dịch Vụ Cấp Cứu 24/7',
        desc: 'Đội ngũ trực ban cấp cứu hồi sức thường trực phản ứng nhanh, cơ động sẵn sàng xử lý mọi ca bệnh.',
        badge: 'Điện thoại: 0225 3859 135',
        iconKey: 'clock',
      },
      {
        id: 'sc-2',
        title: 'Khám Bảo Hiểm Y Tế (BHYT)',
        desc: 'Áp dụng đầy đủ quyền lợi bảo lãnh đúng tuyến và trái tuyến thuận lợi đúng theo thông tư Bộ Y tế hiện hành.',
        badge: 'Thủ tục nhanh chóng',
        iconKey: 'shield',
      },
      {
        id: 'sc-3',
        title: 'Khám Sức Khỏe Doanh Nghiệp',
        desc: 'Thiết kế gói kiểm tra sức khỏe tổng quát riêng biệt định kỳ cho các công ty, cụm công nghiệp tại Thủy Nguyên.',
        badge: 'Chiết khấu ưu đãi',
        iconKey: 'sparkles',
      },
    ],
    historyEyebrow: 'Lịch Sử & Sứ Mệnh',
    historyTitle: 'Hơn Nửa Thế Kỷ Đồng Hành và Bảo Vệ Sức Khỏe Cộng Đồng',
    historyDescription:
      'Thành lập từ những năm gian khó đấu tranh cách mạng, Bệnh viện Đa khoa Thủy Nguyên luôn tự hào là điểm tựa y tế tin cậy của thành phố Hải Phòng. Chúng tôi không ngừng phấn đấu vươn mình, đổi mới hạ tầng, đào tạo nâng cấp chuyên sâu nguồn nhân lực y khoa nhằm cung cấp giải pháp chăm sóc sức khỏe toàn diện.',
    historyQuote:
      '"Lấy sức khỏe người bệnh làm tôn chỉ hoạt động, chúng tôi liên tục cải tiến quy trình số hóa, đặt lịch linh hoạt và tối ưu tiện ích để người dân tiếp cận y học hiện đại ngay tại địa phương."',
    awardsEyebrow: 'Cam Kết Y Đức',
    awardsTitle: 'Danh Hiệu & Thành Tựu Tiêu Biểu',
    awardsList: [
      'Đơn vị văn hóa xuất sắc của Thành phố Hải Phòng nhiều năm liền.',
      'Huân chương Lao động hạng Ba do Chủ tịch nước trao tặng.',
      'Điểm chất lượng bệnh viện đạt chuẩn cao, phục vụ tận tâm chuyên nghiệp.',
    ],
    statItems: [
      { id: 'si-1', value: '550+', label: 'Giường bệnh thực kê', sub: 'Quy trình vận hành tối ưu hóa' },
      { id: 'si-2', value: '320+', label: 'Y bác sĩ & Cán bộ y tế', sub: 'Giàu y đức, trình độ đại học trở lên' },
      { id: 'si-3', value: '25+', label: 'Chuyên khoa lâm sàng', sub: 'Đầy đủ phòng khám chuyên khoa' },
      { id: 'si-4', value: '50+', label: 'Năm hoạt động cống hiến', sub: 'Được Đảng & Nhà nước trao tặng huân chương' },
    ],
    deptSectionEyebrow: 'Khối Lâm Sàng & Cận Lâm Sàng',
    deptSectionTitle: 'Chuyên Khoa Chuyên Môn Điển Hình',
    deptSectionDescription:
      'Hệ thống các khoa lâm sàng và cận lâm sàng được tổ chức bài bản, liên tục nâng cấp công nghệ điều trị hiện đại nhằm nâng tầm sức khỏe cộng đồng.',
    doctorSectionEyebrow: 'Đội Ngũ Y Bác Sĩ',
    doctorSectionTitle: 'Y Bác Sĩ Tiêu Biểu Thủy Nguyên',
    doctorSectionDescription:
      'Hội tụ các chuyên gia đầu ngành giỏi chuyên môn, tận tâm hết mình hỗ trợ vì sức khỏe và bình an của bạn và gia đình.',
  },
  footer: {
    brandTitle: 'Bệnh Viện Đa Khoa',
    brandSubtitle: 'Thủy Nguyên Hải Phòng',
    description:
      'Thành lập và cống hiến vì sức sống lâu dài bền vững của nhân dân Huyện đảo và Thành phố Hoa phượng đỏ. Luôn phấn đấu hết lòng xây dựng mô hình y tế chuẩn mực cao.',
    rankTitle: 'Bệnh Viện Hạng I',
    rankSubtitle: 'Sở Y tế Thành phố Hải Phòng',
    quickLinksTitle: 'Liên Kết Nhanh',
    quickLinks: [
      { label: 'Trang Chủ', target: 'trang-chu' },
      { label: 'Giới Thiệu Chung', target: 'gioi-thieu' },
      { label: 'Khoa Phòng Chuyên Môn', target: 'khoa-phong' },
      { label: 'Đội Ngũ Bác Sĩ', target: 'bac-si' },
      { label: 'Tin Tức Hoạt Động', target: 'tin-tuc' },
    ],
    actionLinksTitle: 'Cổng Tiếp Đón',
    actionLinks: [
      { label: 'Đặt lịch khám bệnh', target: 'dat-lich' },
      { label: 'Tra cứu lịch hẹn khám', target: 'tra-cuu' },
      { label: 'Liên hệ & Gọi tổng đài', target: 'lien-he' },
    ],
    infoTitle: 'Thông Tin Khác',
    workingHoursLabel: 'Khám hành chính: Thứ 2 - Thứ 6',
    workingHoursDetail: 'Sáng: 07:00 - 11:30 | Chiều: 13:30 - 17:00',
    copyrightText:
      '© 2026 Bản quyền thuộc về Bệnh viện Đa khoa Thủy Nguyên Hải Phòng. Trang web phát triển tương thích cao.',
    privacyLabel: 'Chính sách bảo mật',
    termsLabel: 'Điều khoản dịch vụ',
  },
};

const INITIAL_SCHEDULES: Schedule[] = [
  // Dr. Hoai (dr-hoai) - Khoa Kham Benh
  { id: 'SCH-001', doctorId: 'dr-hoai', doctorName: 'BSCKI. Đỗ Thị Hoài', departmentId: 'kham-benh', departmentName: 'Khoa Khám Bệnh', date: new Date().toISOString().split('T')[0], timeSlot: '07:30-08:30', shiftType: 'Ca sáng', room: 'Phòng Khám 101', status: 'Đang mở', note: 'Khám sàng lọc ban đầu & phân luồng BHYT', maxPatients: 5, currentPatients: 2 },
  { id: 'SCH-002', doctorId: 'dr-hoai', doctorName: 'BSCKI. Đỗ Thị Hoài', departmentId: 'kham-benh', departmentName: 'Khoa Khám Bệnh', date: new Date().toISOString().split('T')[0], timeSlot: '08:30-09:30', shiftType: 'Ca sáng', room: 'Phòng Khám 101', status: 'Đang mở', note: 'Tiếp nhận bệnh nhân đặt hẹn trực tuyến', maxPatients: 5, currentPatients: 4 },
  { id: 'SCH-003', doctorId: 'dr-hoai', doctorName: 'BSCKI. Đỗ Thị Hoài', departmentId: 'kham-benh', departmentName: 'Khoa Khám Bệnh', date: new Date().toISOString().split('T')[0], timeSlot: '09:30-10:30', shiftType: 'Ca sáng', room: 'Phòng Khám 101', status: 'Đã đầy', note: 'Đã đủ chỉ tiêu tiếp đón ca sáng', maxPatients: 5, currentPatients: 5 },
  { id: 'SCH-013', doctorId: 'dr-hoai', doctorName: 'BSCKI. Đỗ Thị Hoài', departmentId: 'kham-benh', departmentName: 'Khoa Khám Bệnh', date: new Date().toISOString().split('T')[0], timeSlot: '13:30-14:30', shiftType: 'Ca chiều', room: 'Phòng Khám 101', status: 'Đang mở', note: 'Khám tổng quát và tiếp nhận lịch hẹn buổi chiều', maxPatients: 5, currentPatients: 1 },

  // Dr. Thanh (dr-thanh) - Khoa Cap Cuu
  { id: 'SCH-006', doctorId: 'dr-thanh', doctorName: 'BSCKI. Chu Hồng Thanh', departmentId: 'cap-cuu', departmentName: 'Khoa Cấp Cứu Hồi Sức', date: new Date().toISOString().split('T')[0], timeSlot: '07:30-08:30', shiftType: 'Trực cấp cứu 24/7', room: 'Khu Cấp Cứu Tầng 1', status: 'Đang mở', note: 'Kíp trực cấp cứu nội - hồi sức', maxPatients: 5, currentPatients: 1 },
  { id: 'SCH-007', doctorId: 'dr-thanh', doctorName: 'BSCKI. Chu Hồng Thanh', departmentId: 'cap-cuu', departmentName: 'Khoa Cấp Cứu Hồi Sức', date: new Date().toISOString().split('T')[0], timeSlot: '08:30-09:30', shiftType: 'Ca sáng', room: 'Khu Cấp Cứu Tầng 1', status: 'Đang mở', note: 'Sẵn sàng tiếp nhận ca chuyển tuyến', maxPatients: 5, currentPatients: 0 },
  { id: 'SCH-008', doctorId: 'dr-thanh', doctorName: 'BSCKI. Chu Hồng Thanh', departmentId: 'cap-cuu', departmentName: 'Khoa Cấp Cứu Hồi Sức', date: new Date().toISOString().split('T')[0], timeSlot: '09:30-10:30', shiftType: 'Ca sáng', room: 'Khu Cấp Cứu Tầng 1', status: 'Đang mở', note: 'Theo dõi sinh tồn nội viện', maxPatients: 5, currentPatients: 3 },

  // Dr. Nghia (dr-nghia) - Khoa San
  { id: 'SCH-009', doctorId: 'dr-nghia', doctorName: 'BSCKII. Phạm Hữu Nghĩa', departmentId: 'san-phu', departmentName: 'Khoa Phụ Sản', date: new Date().toISOString().split('T')[0], timeSlot: '08:30-09:30', shiftType: 'Ca sáng', room: 'Phòng Sản 202', status: 'Đang mở', note: 'Khám thai định kỳ & siêu âm sản khoa', maxPatients: 5, currentPatients: 4 },
  { id: 'SCH-010', doctorId: 'dr-nghia', doctorName: 'BSCKII. Phạm Hữu Nghĩa', departmentId: 'san-phu', departmentName: 'Khoa Phụ Sản', date: new Date().toISOString().split('T')[0], timeSlot: '09:30-10:30', shiftType: 'Ca sáng', room: 'Phòng Sản 202', status: 'Đang mở', note: 'Tư vấn thai sản trọn gói', maxPatients: 5, currentPatients: 2 },

  // Dr. Yen (dr-yen) - Khoa Nhi
  { id: 'SCH-011', doctorId: 'dr-yen', doctorName: 'BSCKII. Đinh Thị Yến', departmentId: 'nhi-khoa', departmentName: 'Khoa Nhi', date: new Date().toISOString().split('T')[0], timeSlot: '08:30-09:30', shiftType: 'Ca sáng', room: 'Phòng Nhi 108', status: 'Đang mở', note: 'Khám hô hấp & dinh dưỡng trẻ em', maxPatients: 5, currentPatients: 1 },
  { id: 'SCH-012', doctorId: 'dr-yen', doctorName: 'BSCKII. Đinh Thị Yến', departmentId: 'nhi-khoa', departmentName: 'Khoa Nhi', date: new Date().toISOString().split('T')[0], timeSlot: '09:30-10:30', shiftType: 'Ca sáng', room: 'Phòng Nhi 108', status: 'Đã đầy', note: 'Ca khám nhi chuyên sâu', maxPatients: 5, currentPatients: 5 },
];

const EXISTING_DEFAULT_DOCTOR_IDS = new Set(['dr-huy', 'dr-hoai', 'dr-nghia', 'dr-yen']);

const EXTRA_DOCTOR_ACCOUNTS: UserAccount[] = DOCTORS.filter(
  (d) => !EXISTING_DEFAULT_DOCTOR_IDS.has(d.id)
).map((d, idx) => ({
  id: `ACC-${String(9 + idx).padStart(3, '0')}`,
  username: d.id,
  fullName: d.name,
  role: 'Doctor',
  specialtyId: d.specialtyId,
  status: 'Active',
  password: 'Doctor@123',
}));

const DEFAULT_ACCOUNTS: UserAccount[] = [
  { id: 'ACC-001', username: 'admin', fullName: 'Phòng CNTT - Admin', role: 'Admin', status: 'Active', password: 'Admin@1102' },
  { id: 'ACC-002', username: 'letan', fullName: 'Lễ tân Nguyễn Thị Hoa', role: 'Receptionist', status: 'Active', password: 'Letan@123' },
  { id: 'ACC-003', username: 'dr-huy', fullName: 'ThS.BS. Nguyễn Văn Huy', role: 'Doctor', specialtyId: 'ngoai-tong-hop', status: 'Active', password: 'Doctor@123' },
  { id: 'ACC-004', username: 'dr-hoai', fullName: 'BSCKI. Đỗ Thị Hoài', role: 'Doctor', specialtyId: 'kham-benh', status: 'Active', password: 'Doctor@123' },
  { id: 'ACC-005', username: 'dr-nghia', fullName: 'BSCKII. Phạm Hữu Nghĩa', role: 'Doctor', specialtyId: 'san-phu', status: 'Active', password: 'Doctor@123' },
  { id: 'ACC-006', username: 'dr-yen', fullName: 'BSCKII. Đinh Thị Yến', role: 'Doctor', specialtyId: 'nhi-khoa', status: 'Active', password: 'Doctor@123' },
  ...EXTRA_DOCTOR_ACCOUNTS,
  { id: 'ACC-007', username: '0912345678', fullName: 'Nguyễn Văn Mạnh', role: 'Patient', status: 'Active', phone: '0912345678', email: 'manhnguyen@gmail.com', password: 'Benhnhan@123' },
  { id: 'ACC-008', username: '0987654321', fullName: 'Trần Thị Thảo', role: 'Patient', status: 'Active', phone: '0987654321', email: 'thaotran@gmail.com', password: 'Benhnhan@123' },
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>([]);
  const [likedNewsIds, setLikedNewsIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('thuynguyen_liked_news_ids');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [toast, setToast] = useState<ToastNotification | null>(null);
  const [hospitalContact, setHospitalContact] = useState<HospitalContact>({
    hotline: '1900 9095',
    emergency: '0225 3859 135',
    email: 'bvdkthuynguyen@gmail.com',
    address: 'Thôn Bạch Đằng, Xã Thủy Sơn, Huyện Thủy Nguyên, Thành phố Hải Phòng, Việt Nam'
  });
  const [paymentQrCode, setPaymentQrCode] = useState<string>('https://images.unsplash.com/photo-1614741118887-7a4ee193a5fa?auto=format&fit=crop&q=80&w=300');
  const [paymentBankConfig, setPaymentBankConfig] = useState<PaymentBankConfig>(DEFAULT_PAYMENT_BANK_CONFIG);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const pendingBookingWritesRef = useRef<Map<string, Promise<void>>>(new Map());
  const bookingWriteFailuresRef = useRef<Set<string>>(new Set());
  const currentUserRef = useRef<UserAccount | null>(null);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const notify = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3500);
  };

  const dismissToast = () => setToast(null);

  // Real-time synchronization hooks with Firestore Seeding capability
  useEffect(() => {
    // 1. Synchronize Departments
    const unsubDepts = onSnapshot(collection(db, 'departments'), (snapshot) => {
      const list: Department[] = [];
      snapshot.forEach((doc) => {
        list.push(doc.data() as Department);
      });
      if (list.length === 0) {
        DEPARTMENTS.forEach(async (dept) => {
          try {
            await setDoc(doc(db, 'departments', dept.id), dept);
          } catch (e) {
            console.error('Failed to seed dept', dept.id, e);
          }
        });
      } else {
        setDepartments(list);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'departments');
    });

    // 2. Synchronize Doctors
    const unsubDocs = onSnapshot(collection(db, 'doctors'), (snapshot) => {
      const list: Doctor[] = [];
      snapshot.forEach((doc) => {
        list.push(doc.data() as Doctor);
      });
      if (list.length === 0) {
        const formattedDoctors = DOCTORS.map((doc, idx) => ({
          ...doc,
          doctorCode: doc.doctorCode || `BS${101 + idx}`,
          room: doc.room || `Phòng ${101 + idx * 5}`,
          currentSchedule: ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'],
          workStatus: doc.workStatus || ('Đang làm việc' as const),
        }));
        formattedDoctors.forEach(async (docObj) => {
          try {
            await setDoc(doc(db, 'doctors', docObj.id), docObj);
          } catch (e) {
            console.error('Failed to seed doctor', docObj.id, e);
          }
        });
      } else {
        setDoctors(
          list.map((d) => ({
            ...d,
            workStatus: d.workStatus || 'Đang làm việc',
          }))
        );
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'doctors');
    });

    // 3. Synchronize Medicines
    const unsubMeds = onSnapshot(collection(db, 'medicines'), (snapshot) => {
      const list: Medicine[] = [];
      snapshot.forEach((doc) => {
        list.push(doc.data() as Medicine);
      });
      if (list.length === 0) {
        INITIAL_MEDICINES.forEach(async (med) => {
          try {
            await setDoc(doc(db, 'medicines', med.id), med);
          } catch (e) {
            console.error('Failed to seed medicine', med.id, e);
          }
        });
      } else {
        // Sort medicines by id to maintain sequence
        setMedicines(list.sort((a, b) => a.id.localeCompare(b.id)));
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'medicines');
    });

    // 4. Synchronize Accounts & enforce strong default passwords on legacy records
    const unsubAccs = onSnapshot(collection(db, 'accounts'), (snapshot) => {
      const list: UserAccount[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as UserAccount);
      });

      const migratedList = list.map((item) => {
        const defaultMatch = DEFAULT_ACCOUNTS.find((d) => d.id === item.id);
        const currentPw = item.password || '';
        if (validatePassword(currentPw) !== null) {
          const fallbackStrongPw =
            defaultMatch?.password ||
            (item.role === 'Admin'
              ? 'Admin@1102'
              : item.role === 'Receptionist'
              ? 'Letan@123'
              : item.role === 'Doctor'
              ? 'Doctor@123'
              : 'Benhnhan@123');
          const updatedAcc = stripUndefined({ ...item, password: fallbackStrongPw });
          setDoc(doc(db, 'accounts', item.id), updatedAcc).catch((e) =>
            console.error('Failed to migrate weak password for account', item.id, e)
          );
          return updatedAcc;
        }
        return item;
      });

      const missingDefaults: UserAccount[] = [];
      DEFAULT_ACCOUNTS.forEach((acc) => {
        const hasAcc = migratedList.some(
          (item) =>
            item.id === acc.id ||
            (item.role === acc.role &&
              item.username.trim().toLowerCase() === acc.username.trim().toLowerCase())
        );
        if (!hasAcc) {
          missingDefaults.push(acc);
          setDoc(doc(db, 'accounts', acc.id), acc).catch((e) =>
            console.error('Failed to seed missing account', acc.id, e)
          );
        }
      });

      const mergedAccounts =
        migratedList.length > 0 ? [...migratedList, ...missingDefaults] : DEFAULT_ACCOUNTS;
      setAccounts(mergedAccounts);
      const active = currentUserRef.current;
      if (active) {
        const freshActive = mergedAccounts.find((item) => item.id === active.id);
        if (freshActive) {
          setCurrentUser(freshActive);
          sessionStorage.setItem('thuy_nguyen_active_user', JSON.stringify(freshActive));
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'accounts');
    });

    // 5. Synchronize Schedules
    const unsubSchedules = onSnapshot(collection(db, 'schedules'), (snapshot) => {
      const list: Schedule[] = [];
      snapshot.forEach((doc) => {
        list.push(doc.data() as Schedule);
      });
      if (list.length === 0) {
        INITIAL_SCHEDULES.forEach(async (sch) => {
          try {
            await setDoc(doc(db, 'schedules', sch.id), sch);
          } catch (e) {
            console.error('Failed to seed schedule', sch.id, e);
          }
        });
      } else {
        setSchedules(list);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'schedules');
    });

    // 6. Synchronize News Articles
    const unsubNews = onSnapshot(collection(db, 'news'), (snapshot) => {
      const list: NewsArticle[] = [];
      snapshot.forEach((docSnap) => {
        const raw = docSnap.data() as NewsArticle;
        const seedMatch = NEWS_ARTICLES.find((n) => n.id === raw.id);
        list.push({
          ...raw,
          author: raw.author || seedMatch?.author || 'Ban Biên Tập Y Khoa - BVĐK Thủy Nguyên',
          views: typeof raw.views === 'number' ? raw.views : seedMatch?.views ?? 0,
          likes: typeof raw.likes === 'number' ? raw.likes : seedMatch?.likes ?? 0,
          shares: typeof raw.shares === 'number' ? raw.shares : seedMatch?.shares ?? 0,
          galleryImages:
            Array.isArray(raw.galleryImages) && raw.galleryImages.length > 0
              ? raw.galleryImages
              : seedMatch?.galleryImages || [],
          content:
            seedMatch && !raw.content.includes('[IMG:') && raw.content.length <= seedMatch.content.length && !raw.galleryImages
              ? seedMatch.content
              : raw.content,
        });
      });
      if (list.length === 0) {
        NEWS_ARTICLES.forEach(async (newsObj) => {
          try {
            await setDoc(doc(db, 'news', newsObj.id), newsObj);
          } catch (e) {
            console.error('Failed to seed news', newsObj.id, e);
          }
        });
      } else {
        setNewsArticles(list);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'news');
    });

    // 7. Synchronize Bookings
    const unsubBookings = onSnapshot(collection(db, 'bookings'), (snapshot) => {
      const list: Booking[] = [];
      snapshot.forEach((doc) => {
        list.push(doc.data() as Booking);
      });
      if (list.length === 0) {
        const defaultBookings: Booking[] = [
          {
            id: 'DK-020420',
            patientName: 'Nguyễn Văn Mạnh',
            patientPhone: '0912345678',
            patientEmail: 'manhnguyen@gmail.com',
            dob: '1988-10-15',
            gender: 'Nam',
            appointmentDate: new Date().toISOString().split('T')[0],
            appointmentTime: '08:30',
            departmentId: 'noi-tong-hop',
            departmentName: 'Khoa Nội Tổng Hợp',
            doctorId: 'dr-duy',
            doctorName: 'BSCKI. Phạm Văn Duy',
            reason: 'Ấn ngực tức nhói, muốn kiểm tra men gan mỡ máu định kỳ',
            status: 'Completed',
            insuranceCode: 'GD4311542135678',
            queueNumber: 'N-01',
            createdAt: new Date().toLocaleDateString('vi-VN'),
            paymentStatus: 'Paid',
            paymentMethod: 'Chuyển khoản',
            paymentAmount: 120000,
            examinationResult: {
              symptoms: 'Ngực tức nhói nhẹ vùng mỏm tim, ăn uống khó tiêu, người mệt mỏi',
              diagnosis: 'Rối loạn chuyển hóa mỡ máu tăng nhẹ, men gan tăng độ 1, lo dạ dày nhẹ',
              doctorNote: 'Tránh bia rượu nước ngọt, sáng tập thể dục 30p, uống nhiều nước ấm. Tái khám sau 3 tháng.',
              medicines: [
                { medicineId: 'NTH008', name: 'Omeprazole 20mg - NTH', quantity: 15, dosage: 'Sáng uống 1 viên trước ăn 30p', instruction: 'Uống trước ăn sáng 30 phút' }
              ] as PrescriptionItem[]
            }
          },
          {
            id: 'DK-020425',
            patientName: 'Trần Thị Thảo',
            patientPhone: '0987654321',
            patientEmail: 'thaotran@gmail.com',
            dob: '1995-04-20',
            gender: 'Nữ',
            appointmentDate: new Date().toISOString().split('T')[0],
            appointmentTime: '09:30',
            departmentId: 'san-phu',
            departmentName: 'Khoa Phụ Sản',
            doctorId: 'dr-nghia',
            doctorName: 'BSCKII. Phạm Hữu Nghĩa',
            reason: 'Khám thai hành trình tháng thứ 5 định kỳ',
            status: 'Checked-In',
            insuranceCode: 'TE1112456213548',
            queueNumber: 'S-03',
            createdAt: new Date().toLocaleDateString('vi-VN'),
            paymentStatus: 'Paid',
            paymentMethod: 'Tiền mặt',
            paymentAmount: 150000,
          },
          {
            id: 'DK-020430',
            patientName: 'Lê Hoàng Minh',
            patientPhone: '0945623789',
            patientEmail: 'minhhoang@gmail.com',
            dob: '2019-12-05',
            gender: 'Nam',
            appointmentDate: new Date().toISOString().split('T')[0],
            appointmentTime: '10:30',
            departmentId: 'nhi-khoa',
            departmentName: 'Khoa Nhi',
            doctorId: 'dr-yen',
            doctorName: 'BSCKII. Đinh Thị Yến',
            reason: 'Trẻ sốt cao ban đêm, ho khò khè kéo dài',
            status: 'Confirmed',
            queueNumber: 'NH-05',
            createdAt: new Date().toLocaleDateString('vi-VN'),
            paymentStatus: 'Unpaid',
          }
        ];
        defaultBookings.forEach(async (b) => {
          try {
            await setDoc(doc(db, 'bookings', b.id), b);
          } catch (e) {
            console.error('Failed to seed booking', b.id, e);
          }
        });
      } else {
        setBookings(list);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'bookings');
    });

    // 8. Synchronize utility settings (Contact info, QR Code & CMS Site Content)
    const unsubSettings = onSnapshot(collection(db, 'settings'), (snapshot) => {
      let isContactSet = false;
      let isQrSet = false;
      let isBankConfigSet = false;
      let isSiteContentSet = false;
      snapshot.forEach((docSnap) => {
        if (docSnap.id === 'hospitalContact') {
          setHospitalContact(docSnap.data() as HospitalContact);
          isContactSet = true;
        }
        if (docSnap.id === 'paymentQrCode') {
          setPaymentQrCode(docSnap.data().value || '');
          isQrSet = true;
        }
        if (docSnap.id === 'paymentBankConfig') {
          const remote = docSnap.data() as Partial<PaymentBankConfig>;
          setPaymentBankConfig({
            ...DEFAULT_PAYMENT_BANK_CONFIG,
            ...remote,
          });
          isBankConfigSet = true;
        }
        if (docSnap.id === 'siteContent') {
          const remote = docSnap.data() as Partial<SiteContentConfig>;
          setSiteContent({
            home: {
              ...DEFAULT_SITE_CONTENT.home,
              ...(remote.home || {}),
              heroSlides: remote.home?.heroSlides?.length ? remote.home.heroSlides : DEFAULT_SITE_CONTENT.home.heroSlides,
              trustStats: remote.home?.trustStats?.length ? remote.home.trustStats : DEFAULT_SITE_CONTENT.home.trustStats,
              quickPages: remote.home?.quickPages?.length ? remote.home.quickPages : DEFAULT_SITE_CONTENT.home.quickPages,
            },
            intro: {
              ...DEFAULT_SITE_CONTENT.intro,
              ...(remote.intro || {}),
              supportCards: remote.intro?.supportCards?.length ? remote.intro.supportCards : DEFAULT_SITE_CONTENT.intro.supportCards,
              awardsList: remote.intro?.awardsList?.length ? remote.intro.awardsList : DEFAULT_SITE_CONTENT.intro.awardsList,
              statItems: remote.intro?.statItems?.length ? remote.intro.statItems : DEFAULT_SITE_CONTENT.intro.statItems,
            },
            footer: {
              ...DEFAULT_SITE_CONTENT.footer!,
              ...(remote.footer || {}),
              quickLinks: remote.footer?.quickLinks?.length
                ? remote.footer.quickLinks
                : DEFAULT_SITE_CONTENT.footer!.quickLinks,
              actionLinks: remote.footer?.actionLinks?.length
                ? remote.footer.actionLinks
                : DEFAULT_SITE_CONTENT.footer!.actionLinks,
            },
          });
          isSiteContentSet = true;
        }
      });
      if (!isContactSet) {
        const defaultContact = {
          hotline: '1900 9095',
          emergency: '0225 3859 135',
          email: 'bvdkthuynguyen@gmail.com',
          address: 'Thôn Bạch Đằng, Xã Thủy Sơn, Huyện Thủy Nguyên, Thành phố Hải Phòng, Việt Nam'
        };
        setDoc(doc(db, 'settings', 'hospitalContact'), defaultContact).catch(e => console.error(e));
      }
      if (!isQrSet) {
        const defaultQr = 'https://images.unsplash.com/photo-1614741118887-7a4ee193a5fa?auto=format&fit=crop&q=80&w=300';
        setDoc(doc(db, 'settings', 'paymentQrCode'), { value: defaultQr }).catch(e => console.error(e));
      }
      if (!isBankConfigSet) {
        setDoc(doc(db, 'settings', 'paymentBankConfig'), DEFAULT_PAYMENT_BANK_CONFIG).catch(e => console.error(e));
      }
      if (!isSiteContentSet) {
        setDoc(doc(db, 'settings', 'siteContent'), DEFAULT_SITE_CONTENT).catch(e => console.error(e));
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'settings');
    });

    // 9. One-time idempotent seeding for 50 patient accounts + 50 medical records & prescriptions
    let seedCancelled = false;
    const seed50PatientsAndRecords = async () => {
      try {
        const markerRef = doc(db, 'settings', 'seed_50_patients_v1');
        const markerSnap = await getDoc(markerRef);
        if (seedCancelled || markerSnap.exists()) return;

        const batch = writeBatch(db);
        SEED_50_PATIENT_ACCOUNTS.forEach((acc) => {
          batch.set(doc(db, 'accounts', acc.id), stripUndefined(acc));
        });
        SEED_50_BOOKINGS.forEach((bk) => {
          batch.set(doc(db, 'bookings', bk.id), stripUndefined(bk));
        });
        batch.set(markerRef, {
          seededAt: new Date().toISOString(),
          patientsCount: SEED_50_PATIENT_ACCOUNTS.length,
          recordsCount: SEED_50_BOOKINGS.length,
        });
        await batch.commit();
      } catch (err) {
        console.error('Failed to seed 50 patient accounts and medical records:', err);
      }
    };
    seed50PatientsAndRecords();

    // 10. Load Session User
    const storedUser = sessionStorage.getItem('thuy_nguyen_active_user');
    if (storedUser) {
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch (err) {
        console.error(err);
      }
    }

    return () => {
      seedCancelled = true;
      unsubDepts();
      unsubDocs();
      unsubMeds();
      unsubAccs();
      unsubSchedules();
      unsubNews();
      unsubBookings();
      unsubSettings();
    };
  }, []);

  const login = async (username: string, role: string, password?: string): Promise<UserAccount> => {
    // Search live Firestore accounts first, falling back to DEFAULT_ACCOUNTS during initial sync
    const normalized = username.toLowerCase();
    const isAccountMatch = (acc: UserAccount) =>
      acc.role === role &&
      (acc.username.toLowerCase() === normalized ||
        (acc.role === 'Patient' && Boolean(acc.phone) && acc.phone!.toLowerCase() === normalized));
    const match =
      accounts.find(isAccountMatch) ||
      DEFAULT_ACCOUNTS.find(isAccountMatch);
    if (match) {
      if (match.status === 'Locked') {
        throw new Error('Tài khoản của bạn đã bị khóa bởi quản trị trị!');
      }
      if (password !== undefined) {
        const defaultStrongPw =
          match.role === 'Admin'
            ? 'Admin@1102'
            : match.role === 'Receptionist'
            ? 'Letan@123'
            : match.role === 'Doctor'
            ? 'Doctor@123'
            : 'Benhnhan@123';
        const storedPassword = match.password && validatePassword(match.password) === null ? match.password : defaultStrongPw;
        if (password !== storedPassword) {
          throw new Error('Mật khẩu không chính xác!');
        }
      }
      setCurrentUser(match);
      sessionStorage.setItem('thuy_nguyen_active_user', JSON.stringify(match));
      return match;
    } else {
      // Fallback auto-create patient account only if phone is valid (VN 10-digit or international +...) AND supplied password is strong
      if (role === 'Patient' && (/^0\d{9}$/.test(username) || /^\+[1-9]\d{6,14}$/.test(username))) {
        const pwToUse = (password || '').trim();
        const pwErr = validatePassword(pwToUse);
        if (pwErr) {
          throw new Error('Tài khoản chưa đăng ký. Vui lòng chọn "Đăng ký ngay" và đặt mật khẩu đủ mạnh (ít nhất 8 ký tự, chữ, số, ký hiệu đặc biệt)!');
        }
        const newPatient: UserAccount = {
          id: `ACC-PAT-${Date.now().toString().slice(-4)}`,
          username,
          fullName: 'Bệnh Nhân Mới',
          role: 'Patient',
          phone: username,
          status: 'Active',
          password: pwToUse,
        };
        try {
          await setDoc(doc(db, 'accounts', newPatient.id), stripUndefined(newPatient));
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `accounts/${newPatient.id}`);
        }
        setCurrentUser(newPatient);
        sessionStorage.setItem('thuy_nguyen_active_user', JSON.stringify(newPatient));
        return newPatient;
      }
      throw new Error('Tài khoản không chính xác hoặc không đúng vai trò lựa chọn!');
    }
  };

  const logout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('thuy_nguyen_active_user');
  };

  const registerPatient = async (
    username: string,
    fullName: string,
    phone: string,
    email: string,
    cccd?: string,
    gender?: 'Nam' | 'Nữ' | 'Khác',
    dob?: string,
    address?: string,
    password?: string,
    insuranceCode?: string
  ): Promise<UserAccount> => {
    const cleanPhone = (phone || username).trim();
    const isForeign = cleanPhone.startsWith('+');
    const phoneErr = validatePhone(cleanPhone, isForeign);
    if (phoneErr) {
      throw new Error(phoneErr);
    }
    const pwErr = validatePassword(password || '');
    if (pwErr) {
      throw new Error(pwErr);
    }
    if (cccd && cccd.trim()) {
      const cccdErr = validateCccd(cccd, false, isForeign);
      if (cccdErr) throw new Error(cccdErr);
    }
    if (insuranceCode && insuranceCode.trim()) {
      const bhytErr = validateBhyt(insuranceCode, false);
      if (bhytErr) throw new Error(bhytErr);
    }
    const exists =
      accounts.some(
        (acc) =>
          acc.username.toLowerCase() === cleanPhone.toLowerCase() ||
          (acc.phone && acc.phone.toLowerCase() === cleanPhone.toLowerCase())
      ) ||
      DEFAULT_ACCOUNTS.some(
        (acc) =>
          acc.username.toLowerCase() === cleanPhone.toLowerCase() ||
          (acc.phone && acc.phone.toLowerCase() === cleanPhone.toLowerCase())
      );
    if (exists) {
      throw new Error('Số điện thoại/Tên đăng nhập này đã tồn tại trên hệ thống!');
    }
    const newPatient: UserAccount = stripUndefined({
      id: `ACC-PAT-${Date.now().toString().slice(-4)}`,
      username: cleanPhone,
      fullName,
      role: 'Patient',
      phone: cleanPhone,
      email,
      cccd: cccd?.trim() || undefined,
      insuranceCode: insuranceCode?.trim().toUpperCase() || undefined,
      gender,
      dob,
      address: address?.trim() || undefined,
      status: 'Active',
      password: password!
    });
    try {
      await setDoc(doc(db, 'accounts', newPatient.id), newPatient);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `accounts/${newPatient.id}`);
    }
    setCurrentUser(newPatient);
    sessionStorage.setItem('thuy_nguyen_active_user', JSON.stringify(newPatient));
    return newPatient;
  };

  const updateOwnProfile = async (payload: UpdateOwnProfilePayload): Promise<UserAccount> => {
    const active = currentUserRef.current || currentUser;
    if (!active) {
      throw new Error('Vui lòng đăng nhập để cập nhật thông tin cá nhân!');
    }

    const cleanName = payload.fullName.trim();
    if (!cleanName) {
      throw new Error('Vui lòng nhập họ và tên!');
    }

    const cleanPhone = payload.phone.trim();
    const isForeign = cleanPhone.startsWith('+');
    const phoneErr = validatePhone(cleanPhone, isForeign);
    if (phoneErr) {
      throw new Error(phoneErr);
    }

    const duplicatePhone =
      accounts.some(
        (acc) =>
          acc.id !== active.id &&
          (acc.username.toLowerCase() === cleanPhone.toLowerCase() ||
            (acc.phone && acc.phone.toLowerCase() === cleanPhone.toLowerCase()))
      ) ||
      DEFAULT_ACCOUNTS.some(
        (acc) =>
          acc.id !== active.id &&
          (acc.username.toLowerCase() === cleanPhone.toLowerCase() ||
            (acc.phone && acc.phone.toLowerCase() === cleanPhone.toLowerCase()))
      );
    if (duplicatePhone) {
      throw new Error('Số điện thoại này đã được tài khoản khác sử dụng!');
    }

    const cleanCccd = payload.cccd?.trim().toUpperCase() || '';
    if (cleanCccd) {
      const cccdErr = validateCccd(cleanCccd, false, isForeign);
      if (cccdErr) throw new Error(cccdErr);
    }

    const cleanBhyt = payload.insuranceCode?.trim().toUpperCase() || '';
    if (cleanBhyt) {
      const bhytErr = validateBhyt(cleanBhyt, false);
      if (bhytErr) throw new Error(bhytErr);
    }

    const liveExisting = accounts.find((a) => a.id === active.id) || active;
    const defaultStrongPw =
      active.role === 'Admin'
        ? 'Admin@1102'
        : active.role === 'Receptionist'
        ? 'Letan@123'
        : active.role === 'Doctor'
        ? 'Doctor@123'
        : 'Benhnhan@123';
    let nextPassword = liveExisting.password || active.password || defaultStrongPw;
    if (payload.newPassword && payload.newPassword.trim()) {
      const currentStoredPw =
        liveExisting.password && validatePassword(liveExisting.password) === null
          ? liveExisting.password
          : defaultStrongPw;
      if ((payload.currentPassword || '') !== currentStoredPw) {
        throw new Error('Mật khẩu hiện tại không chính xác!');
      }
      const pwErr = validatePassword(payload.newPassword.trim());
      if (pwErr) throw new Error(pwErr);
      nextPassword = payload.newPassword.trim();
    }

    const updatedAccount: UserAccount = stripUndefined({
      ...liveExisting,
      username: active.role === 'Patient' ? cleanPhone : liveExisting.username,
      fullName: cleanName,
      phone: cleanPhone,
      email: payload.email?.trim() || '',
      dob: payload.dob?.trim() || '',
      gender: payload.gender || liveExisting.gender || 'Nam',
      cccd: cleanCccd,
      insuranceCode: cleanBhyt,
      address: payload.address?.trim() || '',
      password: nextPassword,
    });

    try {
      await setDoc(doc(db, 'accounts', active.id), updatedAccount);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `accounts/${active.id}`);
    }

    setAccounts((prev) => prev.map((a) => (a.id === updatedAccount.id ? updatedAccount : a)));
    setCurrentUser(updatedAccount);
    sessionStorage.setItem('thuy_nguyen_active_user', JSON.stringify(updatedAccount));

    // Sync updated patient details into bookings owned by this patient so changing phone/info keeps everything connected
    if (active.role === 'Patient') {
      const oldPhones = new Set(
        [active.phone, active.username, liveExisting.phone, liveExisting.username]
          .map((v) => (v || '').trim().toLowerCase())
          .filter(Boolean)
      );
      const oldCccd = (active.cccd || liveExisting.cccd || '').trim().toUpperCase();

      const matchingBookings = bookings.filter((b) => {
        if (b.status === 'Cancelled') return false;
        if (b.patientAccountId && b.patientAccountId === active.id) return true;
        if (b.patientPhone && oldPhones.has(b.patientPhone.trim().toLowerCase())) return true;
        if (oldCccd && b.cccd && b.cccd.trim().toUpperCase() === oldCccd) return true;
        return false;
      });

      for (const b of matchingBookings) {
        const patch: Partial<Booking> =
          b.status === 'Completed'
            ? {
                patientAccountId: updatedAccount.id,
                patientPhone: cleanPhone,
              }
            : {
                patientAccountId: updatedAccount.id,
                patientName: cleanName,
                patientPhone: cleanPhone,
                patientEmail: updatedAccount.email || '',
                ...(updatedAccount.dob ? { dob: updatedAccount.dob } : {}),
                ...(updatedAccount.gender ? { gender: updatedAccount.gender } : {}),
                ...(cleanCccd ? { cccd: cleanCccd } : {}),
                ...(cleanBhyt ? { insuranceCode: cleanBhyt } : {}),
              };
        try {
          await updateDoc(doc(db, 'bookings', b.id), stripUndefined(patch) as Record<string, unknown>);
        } catch (err) {
          console.error('Failed to sync booking after profile update:', b.id, err);
        }
      }
    }

    return updatedAccount;
  };

  const addBooking = (bookingData: Omit<Booking, 'id' | 'createdAt' | 'status' | 'paymentStatus' | 'queueNumber'>) => {
    let prevScheduleSnapshot: Schedule | null = null;
    // 1. Check schedule constraints (Tránh chồng lấn lịch & ca đã khóa)
    if (bookingData.scheduleId) {
      const schIdx = schedules.findIndex((s) => s.id === bookingData.scheduleId);
      if (schIdx !== -1) {
        const sch = schedules[schIdx];
        if (sch.status === 'Tạm hoãn' || sch.status === 'Hoàn thành') {
          throw new Error(
            `Khung giờ "${sch.timeSlot}" của bác sĩ "${sch.doctorName}" hiện đang ở trạng thái "${sch.status}". Vui lòng chọn khung giờ khác!`
          );
        }
        if (sch.status === 'Đã đầy' || sch.currentPatients >= sch.maxPatients) {
          throw new Error(
            `Lỗi chồng lấn lịch đăng ký: Khung giờ "${sch.timeSlot}" của bác sĩ "${sch.doctorName}" đã đầy (${sch.maxPatients}/${sch.maxPatients} bệnh nhân). Vui lòng chọn khung giờ hoặc bác sĩ khác!`
          );
        }

        prevScheduleSnapshot = sch;
        const nextPatients = sch.currentPatients + 1;
        const updatedSch: Schedule = stripUndefined({
          ...sch,
          currentPatients: nextPatients,
          status: nextPatients >= sch.maxPatients ? 'Đã đầy' : sch.status || 'Đang mở',
        });
        setSchedules((prev) => prev.map((item) => (item.id === sch.id ? updatedSch : item)));
        setDoc(doc(db, 'schedules', sch.id), updatedSch).catch((error) => {
          console.error('Failed to update schedule count:', error);
          setSchedules((prev) => prev.map((item) => (item.id === sch.id ? sch : item)));
          notify('Không thể cập nhật số chỗ lịch trực trên máy chủ.', 'error');
        });
      }
    }

    const id = `DK-${Date.now().toString().slice(-6)}`;
    const randomCode = Math.floor(10 + Math.random() * 89);
    const prefix = DEPARTMENT_INITIALS_MAP[bookingData.departmentId] || 'QT';
    const queueNumber = `${prefix}-${randomCode}`;

    const newBooking: Booking = stripUndefined({
      ...bookingData,
      id,
      status: 'Pending',
      paymentStatus: 'Unpaid',
      queueNumber,
      createdAt: new Date().toLocaleDateString('vi-VN'),
    });

    setBookings((prev) => [newBooking, ...prev]);

    const writePromise = setDoc(doc(db, 'bookings', id), newBooking)
      .catch((error) => {
        console.error('Failed to save booking:', error);
        bookingWriteFailuresRef.current.add(id);
        setBookings((prev) => prev.filter((item) => item.id !== id));
        if (prevScheduleSnapshot) {
          const rollbackSch = prevScheduleSnapshot;
          setSchedules((prev) => prev.map((item) => (item.id === rollbackSch.id ? rollbackSch : item)));
          setDoc(doc(db, 'schedules', rollbackSch.id), rollbackSch).catch(() => {});
        }
        notify('Không thể đồng bộ phiếu đặt lịch lên hệ thống.', 'error');
      })
      .finally(() => {
        pendingBookingWritesRef.current.delete(id);
      });
    pendingBookingWritesRef.current.set(id, writePromise);

    return newBooking;
  };

  const waitForPendingBookingWrite = async (bookingId: string) => {
    const pending = pendingBookingWritesRef.current.get(bookingId);
    if (pending) {
      await pending;
    }
    if (bookingWriteFailuresRef.current.has(bookingId)) {
      bookingWriteFailuresRef.current.delete(bookingId);
      throw new Error('Không thể đồng bộ phiếu đặt lịch lên hệ thống.');
    }
  };

  const updateBooking = async (bookingId: string, updatedFields: Partial<Booking>) => {
    try {
      await waitForPendingBookingWrite(bookingId);
      const sanitizedFields = stripUndefined(updatedFields);
      await updateDoc(doc(db, 'bookings', bookingId), sanitizedFields as Record<string, unknown>);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
    }
  };

  const updateBookingStatus = async (bookingId: string, status: Booking['status']) => {
    const targetBooking = bookings.find((b) => b.id === bookingId);
    try {
      await waitForPendingBookingWrite(bookingId);
      await updateDoc(doc(db, 'bookings', bookingId), { status });

      if (
        status === 'Cancelled' &&
        targetBooking &&
        targetBooking.status !== 'Cancelled' &&
        targetBooking.scheduleId
      ) {
        const linkedSchedule = schedules.find((s) => s.id === targetBooking.scheduleId);
        if (linkedSchedule && linkedSchedule.currentPatients > 0) {
          const nextPatients = Math.max(0, linkedSchedule.currentPatients - 1);
          const nextStatus =
            linkedSchedule.status === 'Đã đầy' && nextPatients < linkedSchedule.maxPatients
              ? 'Đang mở'
              : linkedSchedule.status || 'Đang mở';
          setSchedules((prev) =>
            prev.map((s) =>
              s.id === linkedSchedule.id
                ? { ...s, currentPatients: nextPatients, status: nextStatus }
                : s
            )
          );
          await updateDoc(doc(db, 'schedules', linkedSchedule.id), {
            currentPatients: nextPatients,
            status: nextStatus,
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
    }
  };

  const checkInPatient = async (bookingId: string, bookingOverride?: Booking): Promise<Booking> => {
    await waitForPendingBookingWrite(bookingId);
    const booking = bookingOverride || bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Không tìm thấy lịch hẹn');

    const prefix = DEPARTMENT_INITIALS_MAP[booking.departmentId] || 'QT';
    const num = Math.floor(1 + Math.random() * 20).toString().padStart(2, '0');
    const queueNumber = `${prefix}-${num}`;

    const targetBooking: Booking = stripUndefined({
      ...booking,
      status: 'Checked-In',
      queueNumber,
    });

    setBookings((prev) =>
      prev.some((b) => b.id === bookingId)
        ? prev.map((b) => (b.id === bookingId ? targetBooking : b))
        : [targetBooking, ...prev]
    );

    try {
      await setDoc(doc(db, 'bookings', bookingId), targetBooking);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `bookings/${bookingId}`);
    }
    return targetBooking;
  };

  const recordExamination = async (
    bookingId: string,
    symptoms: string,
    diagnosis: string,
    note: string,
    items: PrescriptionItem[],
    images: string[] = []
  ) => {
    // 1. Kiểm tra tồn kho trước khi trừ kho
    for (const item of items) {
      if (item.medicineId?.startsWith('custom-')) {
        continue;
      }
      const dbMed = medicines.find((m) => m.id === item.medicineId);
      if (!dbMed) {
        throw new Error(`Không thấy thuốc ID "${item.medicineId}" trong danh mục sản phẩm!`);
      }
      if (dbMed.stock < item.quantity) {
        throw new Error(
          `Lỗi trừ kho đồng thời: Thuốc "${item.name}" hiện chỉ còn [ ${dbMed.stock} ] viên trong kho. Không thể hoàn thành đơn thuốc (${item.quantity} viên yêu cầu). Vui lòng điều chỉnh lại chủng loại!`
        );
      }
    }

    const cleanImages = images.map((img) => img.trim()).filter(Boolean);

    // 2. Cập nhật booking
    try {
      await waitForPendingBookingWrite(bookingId);
      await updateDoc(
        doc(db, 'bookings', bookingId),
        stripUndefined({
          status: 'Completed',
          examinationResult: {
            symptoms,
            diagnosis,
            doctorNote: note,
            medicines: items,
            images: cleanImages,
          },
        })
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
    }

    // 3. Trực tiếp trừ kho medicine
    for (const item of items) {
      if (!item.medicineId?.startsWith('custom-')) {
        const med = medicines.find((m) => m.id === item.medicineId);
        if (med) {
          try {
            await updateDoc(doc(db, 'medicines', med.id), {
              stock: med.stock - item.quantity
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `medicines/${med.id}`);
          }
        }
      }
    }
  };

  const confirmPayment = async (bookingId: string, method: Booking['paymentMethod'], amount: number) => {
    try {
      await waitForPendingBookingWrite(bookingId);
      await updateDoc(
        doc(db, 'bookings', bookingId),
        stripUndefined({
          paymentStatus: 'Paid',
          paymentMethod: method || 'Tiền mặt',
          paymentAmount: amount,
        })
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
    }
  };

  const updateBookingPaymentAmount = async (bookingId: string, amount: number) => {
    try {
      await waitForPendingBookingWrite(bookingId);
      await updateDoc(doc(db, 'bookings', bookingId), {
        paymentAmount: amount
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
    }
  };

  const addDoctor = async (docObj: Omit<Doctor, 'id'>) => {
    const id = `dr-${Date.now().toString().slice(-4)}`;
    const newDoc: Doctor = stripUndefined({
      ...docObj,
      id,
      room: docObj.room || `Phòng ${101 + Math.floor(Math.random() * 20)}`,
      currentSchedule: docObj.currentSchedule || ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'],
      workStatus: docObj.workStatus || 'Đang làm việc',
    });
    try {
      await setDoc(doc(db, 'doctors', id), newDoc);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `doctors/${id}`);
    }
  };

  const updateDoctor = async (docObj: Doctor) => {
    try {
      await setDoc(doc(db, 'doctors', docObj.id), stripUndefined(docObj));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `doctors/${docObj.id}`);
    }
  };

  const deleteDoctor = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'doctors', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `doctors/${id}`);
    }
  };

  const addMedicine = async (med: Medicine) => {
    const defaultId = `MED-${Math.floor(Math.random() * 8999 + 1000)}`;
    const newMed: Medicine = stripUndefined({
      ...med,
      id: med.id?.trim() || defaultId,
    });
    try {
      await setDoc(doc(db, 'medicines', newMed.id), newMed);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `medicines/${newMed.id}`);
    }
  };

  const updateMedicine = async (med: Medicine) => {
    try {
      await setDoc(doc(db, 'medicines', med.id), stripUndefined(med));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `medicines/${med.id}`);
    }
  };

  const deleteMedicine = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'medicines', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `medicines/${id}`);
    }
  };

  const addUserAccount = async (acc: Omit<UserAccount, 'id'>) => {
    const id = `ACC-${Date.now().toString().slice(-4)}`;
    const newAcc: UserAccount = stripUndefined({ ...acc, id });
    try {
      await setDoc(doc(db, 'accounts', id), newAcc);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `accounts/${id}`);
    }
  };

  const updateUserAccount = async (acc: UserAccount) => {
    const sanitized = stripUndefined(acc);
    try {
      await setDoc(doc(db, 'accounts', acc.id), sanitized);
      if (currentUserRef.current?.id === acc.id) {
        setCurrentUser(sanitized);
        sessionStorage.setItem('thuy_nguyen_active_user', JSON.stringify(sanitized));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `accounts/${acc.id}`);
    }
  };

  const deleteUserAccount = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'accounts', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `accounts/${id}`);
    }
  };

  const addSchedule = async (sch: Omit<Schedule, 'id'>) => {
    const id = `SCH-${Date.now().toString().slice(-4)}`;
    const newSch: Schedule = stripUndefined({
      ...sch,
      id,
      shiftType: sch.shiftType || 'Ca sáng',
      status: sch.status || 'Đang mở',
      room: sch.room || 'Phòng khám chuyên khoa',
      note: sch.note || '',
    });
    try {
      await setDoc(doc(db, 'schedules', id), newSch);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `schedules/${id}`);
    }
  };

  const updateSchedule = async (sch: Schedule) => {
    try {
      await setDoc(doc(db, 'schedules', sch.id), stripUndefined(sch));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `schedules/${sch.id}`);
    }
  };

  const deleteSchedule = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'schedules', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `schedules/${id}`);
    }
  };

  const addNewsArticle = async (newArticle: NewsArticle) => {
    const id = newArticle.id?.trim() || `news-${Date.now()}`;
    const formatted: NewsArticle = stripUndefined({
      ...newArticle,
      id,
      publishDate: newArticle.publishDate || new Date().toLocaleDateString('vi-VN'),
      readTime: newArticle.readTime || '3 phút đọc',
      author: newArticle.author?.trim() || 'Ban Biên Tập Y Khoa - BVĐK Thủy Nguyên',
      views: typeof newArticle.views === 'number' ? newArticle.views : 0,
      likes: typeof newArticle.likes === 'number' ? newArticle.likes : 0,
      shares: typeof newArticle.shares === 'number' ? newArticle.shares : 0,
      galleryImages: (newArticle.galleryImages || []).filter((img) => img.url?.trim()),
    });
    try {
      await setDoc(doc(db, 'news', id), formatted);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `news/${id}`);
    }
  };

  const updateNewsArticle = async (article: NewsArticle) => {
    const cleaned: NewsArticle = stripUndefined({
      ...article,
      author: article.author?.trim() || 'Ban Biên Tập Y Khoa - BVĐK Thủy Nguyên',
      views: typeof article.views === 'number' ? article.views : 0,
      likes: typeof article.likes === 'number' ? article.likes : 0,
      shares: typeof article.shares === 'number' ? article.shares : 0,
      galleryImages: (article.galleryImages || []).filter((img) => img.url?.trim()),
    });
    try {
      await setDoc(doc(db, 'news', article.id), cleaned);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `news/${article.id}`);
    }
  };

  const deleteNewsArticle = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'news', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `news/${id}`);
    }
  };

  const incrementNewsViews = async (id: string) => {
    const target = newsArticles.find((n) => n.id === id);
    if (!target) return;
    const nextViews = (target.views || 0) + 1;
    setNewsArticles((prev) =>
      prev.map((item) => (item.id === id ? { ...item, views: nextViews } : item))
    );
    try {
      await updateDoc(doc(db, 'news', id), {
        views: typeof target.views === 'number' ? increment(1) : nextViews,
      });
    } catch (error) {
      console.error('Failed to increment news views:', error);
    }
  };

  const toggleNewsLike = async (id: string): Promise<boolean> => {
    const target = newsArticles.find((n) => n.id === id);
    const alreadyLiked = likedNewsIds.includes(id);
    const nextLiked = !alreadyLiked;
    const nextLikedIds = nextLiked
      ? [...likedNewsIds, id]
      : likedNewsIds.filter((item) => item !== id);

    setLikedNewsIds(nextLikedIds);
    try {
      localStorage.setItem('thuynguyen_liked_news_ids', JSON.stringify(nextLikedIds));
    } catch {
      // Ignore storage quota errors
    }

    const currentLikes = target?.likes || 0;
    const nextLikes = Math.max(0, currentLikes + (nextLiked ? 1 : -1));
    setNewsArticles((prev) =>
      prev.map((item) => (item.id === id ? { ...item, likes: nextLikes } : item))
    );

    if (target) {
      try {
        await updateDoc(doc(db, 'news', id), {
          likes: nextLikes,
        });
      } catch (error) {
        console.error('Failed to toggle news like:', error);
      }
    }
    return nextLiked;
  };

  const incrementNewsShares = async (id: string) => {
    const target = newsArticles.find((n) => n.id === id);
    if (!target) return;
    const nextShares = (target.shares || 0) + 1;
    setNewsArticles((prev) =>
      prev.map((item) => (item.id === id ? { ...item, shares: nextShares } : item))
    );
    try {
      await updateDoc(doc(db, 'news', id), {
        shares: typeof target.shares === 'number' ? increment(1) : nextShares,
      });
    } catch (error) {
      console.error('Failed to increment news shares:', error);
    }
  };

  const updateHospitalContact = async (contact: HospitalContact) => {
    try {
      await setDoc(doc(db, 'settings', 'hospitalContact'), contact);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/hospitalContact');
    }
  };

  const adminUpdateMedicalRecord = async (
    bookingId: string,
    symptoms: string,
    diagnosis: string,
    doctorNote: string,
    images?: string[]
  ) => {
    const b = bookings.find((bk) => bk.id === bookingId);
    if (!b) return;

    const cleanImages =
      images !== undefined
        ? images.map((img) => img.trim()).filter(Boolean)
        : b.examinationResult?.images || [];

    const updatedResult = b.examinationResult ? {
      ...b.examinationResult,
      symptoms,
      diagnosis,
      doctorNote,
      images: cleanImages,
    } : {
      symptoms,
      diagnosis,
      doctorNote,
      medicines: [],
      images: cleanImages,
    };

    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        examinationResult: updatedResult
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bookingId}`);
    }
  };

  const adminDeleteMedicalRecord = async (bookingId: string) => {
    try {
      await deleteDoc(doc(db, 'bookings', bookingId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `bookings/${bookingId}`);
    }
  };

  const updateDepartmentName = async (id: string, newName: string) => {
    try {
      await updateDoc(doc(db, 'departments', id), { name: newName });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `departments/${id}`);
    }
  };

  const updateDepartment = async (updatedDept: Department) => {
    try {
      await setDoc(doc(db, 'departments', updatedDept.id), stripUndefined(updatedDept));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `departments/${updatedDept.id}`);
    }
  };

  const addDepartment = async (dept: Omit<Department, 'id' | 'imageUrl'> & { id?: string; imageUrl?: string }) => {
    // Generate simple slug (ID) from department name if not supplied
    const fallbackId = dept.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    
    // Ensure final ID is unique
    let finalId = dept.id || fallbackId || `dept-${Date.now()}`;
    let counter = 1;
    const existingIds = new Set(departments.map((d) => d.id));
    while (existingIds.has(finalId)) {
      finalId = `${fallbackId || 'dept'}-${counter}`;
      counter++;
    }
    
    const newDept: Department = stripUndefined({
      id: finalId,
      name: dept.name,
      icon: dept.icon || 'HeartPulse',
      description: dept.description || '',
      highlights: dept.highlights || [],
      imageUrl: dept.imageUrl || 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=800',
      rooms: dept.rooms || [],
    });
    
    try {
      await setDoc(doc(db, 'departments', finalId), newDept);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `departments/${finalId}`);
    }
  };

  const deleteDepartment = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'departments', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `departments/${id}`);
    }
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        bookings,
        medicines,
        doctors,
        departments,
        accounts,
        schedules,
        newsArticles,
        likedNewsIds,
        hospitalContact,
        toast,
        notify,
        dismissToast,
        login,
        logout,
        registerPatient,
        updateOwnProfile,
        addBooking,
        updateBooking,
        updateBookingStatus,
        checkInPatient,
        recordExamination,
        confirmPayment,
        updateBookingPaymentAmount,
        addDoctor,
        updateDoctor,
        deleteDoctor,
        addMedicine,
        updateMedicine,
        deleteMedicine,
        addUserAccount,
        updateUserAccount,
        deleteUserAccount,
        addSchedule,
        updateSchedule,
        deleteSchedule,
        addNewsArticle,
        updateNewsArticle,
        deleteNewsArticle,
        incrementNewsViews,
        toggleNewsLike,
        incrementNewsShares,
        updateHospitalContact,
        paymentQrCode,
        updatePaymentQrCode: async (qr: string) => {
          try {
            await setDoc(doc(db, 'settings', 'paymentQrCode'), { value: qr });
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, 'settings/paymentQrCode');
          }
        },
        paymentBankConfig,
        updatePaymentBankConfig: async (config: PaymentBankConfig) => {
          const sanitized = stripUndefined(config);
          setPaymentBankConfig(sanitized);
          try {
            await setDoc(doc(db, 'settings', 'paymentBankConfig'), sanitized);
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, 'settings/paymentBankConfig');
          }
        },
        siteContent,
        updateSiteContent: async (content: SiteContentConfig) => {
          setSiteContent(content);
          try {
            await setDoc(doc(db, 'settings', 'siteContent'), content);
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, 'settings/siteContent');
          }
        },
        adminUpdateMedicalRecord,
        adminDeleteMedicalRecord,
        updateDepartmentName,
        updateDepartment,
        addDepartment,
        deleteDepartment,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used inside an AppProvider');
  }
  return context;
}
