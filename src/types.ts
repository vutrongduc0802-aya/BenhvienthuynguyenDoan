/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Department {
  id: string;
  name: string;
  icon: string; // lucide icon name
  description: string;
  highlights: string[];
  imageUrl: string;
  rooms?: string[]; // Danh sách phòng khám trực thuộc khoa
}

export type DoctorWorkStatus =
  | 'Đang làm việc'
  | 'Đang trống lịch'
  | 'Nghỉ phép'
  | 'Công tác'
  | 'Tạm nghỉ'
  | 'Đã nghỉ hưu';

export interface Doctor {
  id: string;
  doctorCode?: string; // Mã bác sĩ
  name: string;
  title: string; // e.g. BSCKI, Thạc sĩ, Thầy thuốc ưu tú
  specialtyId: string;
  specialtyName: string;
  imageUrl: string;
  experience: string;
  rating: number;
  room?: string; // Phòng khám
  currentSchedule?: string[]; // Danh sách các ngày làm việc, ví dụ: ["T2", "T3", "T4", "T5", "T6"]
  workStatus?: DoctorWorkStatus; // Tình trạng làm việc hiện tại
}

export interface Booking {
  id: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  dob: string;
  gender: 'Nam' | 'Nữ' | 'Khác';
  cccd?: string; // Số CCCD
  appointmentDate: string;
  appointmentTime: string;
  departmentId: string;
  departmentName: string;
  doctorId: string;
  doctorName: string;
  reason: string;
  status: 'Pending' | 'Confirmed' | 'Checked-In' | 'Completed' | 'Cancelled';
  insuranceCode?: string;
  queueNumber: string; // Số thứ tự phòng khám (STT) sinh tự động, ví dụ: 05, 12...
  createdAt: string;
  paymentStatus: 'Unpaid' | 'Paid';
  paymentMethod?: 'Tiền mặt' | 'Chuyển khoản' | 'Ví điện tử';
  paymentAmount?: number;
  scheduleId?: string; // Khóa phụ liên kết dịch vụ lịch làm việc
  patientAccountId?: string; // ID tài khoản bệnh nhân liên kết
  examinationResult?: {
    symptoms: string;
    diagnosis: string;
    doctorNote: string;
    medicines?: PrescriptionItem[];
    images?: string[];
  };
}

export type ScheduleShiftType =
  | 'Ca sáng'
  | 'Ca chiều'
  | 'Trực cấp cứu 24/7'
  | 'Trực đêm'
  | 'Trực cuối tuần';

export type ScheduleShiftStatus = 'Đang mở' | 'Đã đầy' | 'Tạm hoãn' | 'Hoàn thành';

export interface Schedule {
  id: string;
  doctorId: string;
  doctorName: string;
  departmentId?: string;
  departmentName?: string;
  date: string; // yyyy-mm-dd
  timeSlot: string; // e.g. '07:30-08:30', '17:00-07:00', etc.
  shiftType?: ScheduleShiftType;
  room?: string;
  status?: ScheduleShiftStatus;
  note?: string;
  maxPatients: number; // default 5
  currentPatients: number; // default 0
}

export interface PrescriptionItem {
  medicineId: string;
  name: string;
  quantity: number;
  dosage: string; // Liều lượng: ví dụ "Sáng 1 viên, Tối 1 viên"
  instruction: string; // Cách dùng: "Uống sau ăn", "Uống trước ăn"
}

export interface Medicine {
  id: string; // Mã thuốc
  name: string; // Tên thuốc
  type: string; // Loại thuốc (Kháng sinh, Giảm đau, Tim mạch...)
  unit: string; // Đơn vị tính (Viên, Hộp, Chai...)
  stock: number; // Số lượng tồn kho
  price: number; // Đơn giá bán lẻ
  usage: string; // Hướng dẫn cách dùng mặc định
  specialtyId?: string; // Phân bổ theo Khoa lâm sàng
  specialtyName?: string; // Tên khoa lâm sàng tương ứng
  entryDate?: string; // Ngày nhập kho (yyyy-mm-dd)
  expiryDate?: string; // Hạn sử dụng (yyyy-mm-dd)
  status?: 'Còn hàng' | 'Hết hàng' | 'Ngừng cung cấp'; // Tình trạng trong kho
}

export interface HospitalContact {
  hotline: string;
  emergency: string;
  email: string;
  address: string;
}

export interface PaymentBankConfig {
  mode: 'vietqr' | 'image';
  bankBin: string;
  bankShortName: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  customImageUrl?: string;
}

export interface UserAccount {
  id: string;
  username: string; // Số điện thoại đối với bệnh nhân
  fullName: string;
  role: 'Patient' | 'Doctor' | 'Receptionist' | 'Admin';
  phone?: string;
  email?: string;
  cccd?: string; // Số căn cước công dân / Hộ chiếu
  insuranceCode?: string; // Mã thẻ BHYT
  gender?: 'Nam' | 'Nữ' | 'Khác';
  dob?: string;
  address?: string;
  specialtyId?: string; // dành cho bác sĩ
  status: 'Active' | 'Locked';
  password?: string;
}

export interface ParameterResult {
  parameter: string;
  value: string;
  unit: string;
  referenceRange: string;
  status: 'normal' | 'high' | 'low';
}

export interface TestResult {
  patientId: string;
  patientName: string;
  patientPhone: string;
  cccd?: string; // Số CCCD
  insuranceCode?: string; // Mã BHYT
  dob: string;
  gender: 'Nam' | 'Nữ';
  testDate: string;
  department: string;
  doctor: string;
  parameters: ParameterResult[];
  imagingReport?: {
    type: string; // Siêu âm, X-Quang, CT, MRI
    conclusion: string;
    details: string;
    imageUrl?: string;
  };
  conclusion: string;
  doctorNote: string;
}

export type NewsCategoryId = 'tin-tuc' | 'kien-thuc' | 'thong-bao';

export interface NewsArticleImage {
  url: string;
  caption?: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  category: NewsCategoryId;
  summary: string;
  content: string;
  publishDate: string;
  readTime: string;
  imageUrl: string;
  author?: string;
  views?: number;
  likes?: number;
  shares?: number;
  galleryImages?: NewsArticleImage[];
}

export interface HeroSlideConfig {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  tag: string;
  ctaText: string;
  ctaTarget: string;
  secondaryText: string;
  secondaryTarget: string;
}

export interface HomeTrustStatConfig {
  id: string;
  number: string;
  label: string;
}

export interface HomeQuickPageConfig {
  id: string;
  step: string;
  title: string;
  desc: string;
  cta: string;
}

export interface IntroSupportCardConfig {
  id: string;
  title: string;
  desc: string;
  badge: string;
  iconKey: 'clock' | 'shield' | 'sparkles';
}

export interface IntroStatItemConfig {
  id: string;
  value: string;
  label: string;
  sub: string;
}

export interface SiteContentConfig {
  home: {
    heroSlides: HeroSlideConfig[];
    trustStats: HomeTrustStatConfig[];
    quickAccessEyebrow: string;
    quickAccessTitle: string;
    quickAccessDescription: string;
    quickPages: HomeQuickPageConfig[];
  };
  intro: {
    bannerEyebrow: string;
    bannerTitle: string;
    bannerDescription: string;
    supportCards: IntroSupportCardConfig[];
    historyEyebrow: string;
    historyTitle: string;
    historyDescription: string;
    historyQuote: string;
    awardsEyebrow: string;
    awardsTitle: string;
    awardsList: string[];
    statItems: IntroStatItemConfig[];
    deptSectionEyebrow: string;
    deptSectionTitle: string;
    deptSectionDescription: string;
    doctorSectionEyebrow: string;
    doctorSectionTitle: string;
    doctorSectionDescription: string;
  };
  footer?: FooterContentConfig;
}

export interface FooterLinkConfig {
  label: string;
  target: string;
}

export interface FooterContentConfig {
  brandTitle: string;
  brandSubtitle: string;
  description: string;
  rankTitle: string;
  rankSubtitle: string;
  quickLinksTitle: string;
  quickLinks: FooterLinkConfig[];
  actionLinksTitle: string;
  actionLinks: FooterLinkConfig[];
  infoTitle: string;
  workingHoursLabel: string;
  workingHoursDetail: string;
  copyrightText: string;
  privacyLabel: string;
  termsLabel: string;
}

