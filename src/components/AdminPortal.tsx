/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Shield,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Settings,
  Phone,
  X,
  BarChart3,
  Stethoscope,
  Users,
  Building2,
  CalendarClock,
  Newspaper,
  LayoutTemplate,
  Search,
  Eye,
  DoorOpen,
  Printer,
  Images,
  Heart,
  Share2,
  UserSearch,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  Booking,
  Department,
  Doctor,
  DoctorWorkStatus,
  NewsArticle,
  NewsArticleImage,
  UserAccount,
} from '../types';
import { DEPARTMENTS as SEED_DEPARTMENTS } from '../data';
import {
  BHYT_HINT,
  PASSWORD_HINT,
  sanitizeBhytInput,
  sanitizeFlexibleIdentityInput,
  sanitizeFlexiblePhoneInput,
  validateBhyt,
  validateIdentityFlexible,
  validatePassword,
  validatePhoneFlexible,
} from '../utils/validation';
import AdminStatsPanel from './admin/AdminStatsPanel';
import AdminSchedulesPanel from './admin/AdminSchedulesPanel';
import AdminCmsPanel from './admin/AdminCmsPanel';
import ConfirmDialog from './ConfirmDialog';
import ImageUploadField from './ImageUploadField';
import ArticleImagesField from './ArticleImagesField';
import PatientSearchPanel from './PatientSearchPanel';

export type AdminTabId =
  | 'stats'
  | 'doctors'
  | 'accounts'
  | 'schedules'
  | 'news'
  | 'contact'
  | 'patients'
  | 'departments'
  | 'cms';

interface AdminPortalProps {
  activeTab?: AdminTabId;
  onTabChange?: (tab: AdminTabId) => void;
  onViewScheduleDetail?: (scheduleId: string) => void;
  onViewFullSchedulesTable?: () => void;
}

const DOCTOR_WORK_STATUSES: DoctorWorkStatus[] = [
  'Đang làm việc',
  'Đang trống lịch',
  'Nghỉ phép',
  'Công tác',
  'Tạm nghỉ',
  'Đã nghỉ hưu',
];

function getWorkStatusStyle(status?: DoctorWorkStatus): string {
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

export default function AdminPortal({
  activeTab,
  onTabChange,
  onViewScheduleDetail,
  onViewFullSchedulesTable,
}: AdminPortalProps = {}) {
  const {
    bookings,
    doctors,
    accounts,
    departments,
    schedules,
    addDoctor,
    updateDoctor,
    deleteDoctor,
    addUserAccount,
    updateUserAccount,
    deleteUserAccount,
    newsArticles,
    hospitalContact,
    addNewsArticle,
    updateNewsArticle,
    deleteNewsArticle,
    updateHospitalContact,
    updateDepartment,
    addDepartment,
    deleteDepartment,
  } = useApp();

  const [internalAdminTab, setInternalAdminTab] = useState<AdminTabId>('stats');
  const activeAdminTab = activeTab ?? internalAdminTab;
  const setActiveAdminTab = (tab: AdminTabId) => {
    setInternalAdminTab(tab);
    onTabChange?.(tab);
  };

  // Custom non-blocking interactive confirmation and alert state
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    tone?: 'danger' | 'primary';
    onConfirm: () => void | Promise<void>;
  } | null>(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  const [alertState, setAlertState] = useState<{
    isOpen: boolean;
    message: string;
    type?: 'success' | 'error' | 'info';
  } | null>(null);

  const showCustomAlert = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setAlertState({
      isOpen: true,
      message,
      type,
    });
    setTimeout(() => {
      setAlertState((prev) => (prev && prev.message === message ? null : prev));
    }, 3000);
  };

  const showCustomConfirm = (
    title: string,
    message: string,
    onConfirm: () => void | Promise<void>,
    tone?: 'danger' | 'primary'
  ) => {
    setConfirmState({
      isOpen: true,
      title,
      message,
      tone,
      onConfirm,
    });
  };

  const handleRunConfirm = async () => {
    if (!confirmState || isConfirmLoading) return;
    setIsConfirmLoading(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch (err: any) {
      showCustomAlert(err?.message || 'Thao tác không thành công. Vui lòng thử lại.', 'error');
    } finally {
      setIsConfirmLoading(false);
    }
  };

  // CRUDS states
  const [editingDoc, setEditingDoc] = useState<Doctor | null>(null);
  const [editingAcc, setEditingAcc] = useState<UserAccount | null>(null);

  // News form states
  const [editingNews, setEditingNews] = useState<NewsArticle | null>(null);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCategory, setNewsCategory] = useState<'tin-tuc' | 'kien-thuc' | 'thong-bao'>('tin-tuc');
  const [newsAuthor, setNewsAuthor] = useState('');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsImageUrl, setNewsImageUrl] = useState('');
  const [newsGalleryImages, setNewsGalleryImages] = useState<NewsArticleImage[]>([]);
  const [newsSearchTerm, setNewsSearchTerm] = useState('');
  const newsContentRef = useRef<HTMLTextAreaElement | null>(null);

  // Hospital settings states
  const [phoneHotline, setPhoneHotline] = useState(hospitalContact?.hotline || '');
  const [phoneEmergency, setPhoneEmergency] = useState(hospitalContact?.emergency || '');
  const [emailSupport, setEmailSupport] = useState(hospitalContact?.email || '');
  const [addressClinic, setAddressClinic] = useState(hospitalContact?.address || '');

  React.useEffect(() => {
    if (hospitalContact) {
      setPhoneHotline(hospitalContact.hotline);
      setPhoneEmergency(hospitalContact.emergency);
      setEmailSupport(hospitalContact.email);
      setAddressClinic(hospitalContact.address);
    }
  }, [hospitalContact]);

  // Forms state for Add/Edit Doctors
  const [docName, setDocName] = useState('');
  const [docCode, setDocCode] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docSpecialtyId, setDocSpecialtyId] = useState('noi-tong-hop');
  const [docExperience, setDocExperience] = useState('');
  const [docRoom, setDocRoom] = useState('');
  const [isCustomDocRoom, setIsCustomDocRoom] = useState(false);
  const [docImageUrl, setDocImageUrl] = useState('');
  const [docWorkStatus, setDocWorkStatus] = useState<DoctorWorkStatus>('Đang làm việc');
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [docFilterDeptId, setDocFilterDeptId] = useState('');
  const [docFilterStatus, setDocFilterStatus] = useState('');

  const [accUsername, setAccUsername] = useState('');
  const [accPassword, setAccPassword] = useState('');
  const [accFullName, setAccFullName] = useState('');
  const [accRole, setAccRole] = useState<'Patient' | 'Doctor' | 'Receptionist' | 'Admin'>('Patient');
  const [accPhone, setAccPhone] = useState('');
  const [accEmail, setAccEmail] = useState('');
  const [accDob, setAccDob] = useState('');
  const [accGender, setAccGender] = useState<'Nam' | 'Nữ' | 'Khác'>('Nam');
  const [accCccd, setAccCccd] = useState('');
  const [accInsurance, setAccInsurance] = useState('');
  const [accAddress, setAccAddress] = useState('');
  const [accSpecialtyId, setAccSpecialtyId] = useState('');
  const [accSearchQuery, setAccSearchQuery] = useState('');
  const [accSubRoleTab, setAccSubRoleTab] = useState<'All' | 'Patient' | 'Doctor' | 'Receptionist' | 'Admin'>('All');
  const [viewedAccountDetail, setViewedAccountDetail] = useState<UserAccount | null>(null);

  const [printingAdminTicket, setPrintingAdminTicket] = useState<Booking | null>(null);

  // Localized department editing states
  const [editingDept, setEditingDept] = useState<any>(null);
  const [editedDeptName, setEditedDeptName] = useState('');
  const [editedDeptDescription, setEditedDeptDescription] = useState('');
  const [editedDeptIcon, setEditedDeptIcon] = useState('Stethoscope');
  const [editedDeptHighlights, setEditedDeptHighlights] = useState('');
  const [editedDeptImageUrl, setEditedDeptImageUrl] = useState('');
  const [editedDeptRooms, setEditedDeptRooms] = useState<string[]>([]);
  const [editDeptRoomInput, setEditDeptRoomInput] = useState('');

  // Localized department creation states
  const [showAddDeptModal, setShowAddDeptModal] = useState(false);
  const [newDeptId, setNewDeptId] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptDescription, setNewDeptDescription] = useState('');
  const [newDeptIcon, setNewDeptIcon] = useState('Stethoscope');
  const [newDeptHighlights, setNewDeptHighlights] = useState('');
  const [newDeptImageUrl, setNewDeptImageUrl] = useState('');
  const [newDeptRooms, setNewDeptRooms] = useState<string[]>([]);
  const [newDeptRoomInput, setNewDeptRoomInput] = useState('');

  // Dedicated Clinic Room Manager Modal per Department
  const [managingRoomsDept, setManagingRoomsDept] = useState<Department | null>(null);
  const [roomDraftInput, setRoomDraftInput] = useState('');
  const [renamingRoomOld, setRenamingRoomOld] = useState<string | null>(null);
  const [renamingRoomValue, setRenamingRoomValue] = useState('');

  const getDepartmentRooms = (deptId: string): string[] => {
    const dept = departments.find((d) => d.id === deptId);
    if (dept && Array.isArray(dept.rooms)) {
      return dept.rooms;
    }
    const seedRooms = SEED_DEPARTMENTS.find((d) => d.id === deptId)?.rooms || [];
    const doctorRooms = doctors
      .filter((doc) => doc.specialtyId === deptId && doc.room)
      .map((doc) => doc.room!.trim())
      .filter(Boolean);
    return Array.from(new Set([...seedRooms, ...doctorRooms]));
  };

  // Intelligent department introduction template helper
  const handleAutoSuggestIntro = (deptName: string, isEditing: boolean) => {
    if (!deptName.trim()) {
      showCustomAlert('Vui lòng điền tên chuyên khoa trước để trợ lý nhận diện ngành chuyên môn!', 'error');
      return;
    }

    const nameLower = deptName.toLowerCase();
    let intro = '';
    let highlightsStr = '';

    if (nameLower.includes('khám bệnh')) {
      intro =
        'Khoa Khám Bệnh là cửa ngõ y tế hàng đầu của Bệnh viện Đa khoa Thủy Nguyên, chịu trách nhiệm tiếp nhận và thực hiện công tác khám lâm sàng, cận lâm sàng ban đầu chuyên sâu. Sở hữu sơ đồ luồng người bệnh khoa học và tiện lợi, khoa đảm bảo quy trình đón tiếp nhanh chóng, tận tâm, giảm thiểu tối đa thời gian chờ đợi và nâng cao sự hài lòng cho người dân.';
      highlightsStr =
        'Khám bệnh đa chuyên khoa, Tiếp đón phân luồng điện tử thông minh, Đội ngũ BSCK Thầy thuốc ưu tú, Hỗ trợ thủ tục BHYT trọn gói';
    } else if (nameLower.includes('cấp cứu') || nameLower.includes('hồi sức')) {
      intro =
        'Khoa Cấp Cứu Hồi Sức Tích Cực là lực lượng nòng cốt tiếp nhận cấp cứu và điều trị các trường hợp nguy kịch từ tuyến cơ sở chuyển đến, hoạt động liên tục 24 giờ/ngày và 7 ngày/tuần. Với trang bị thiết bị thở máy, monitor sinh tồn, bơm tiêm điện nhập khẩu và đội ngũ bác sĩ tinh nhuệ phản xạ nhanh, khoa là lá chắn thép bảo vệ sinh mạng thành công.';
      highlightsStr =
        'Xử lý cấp cứu tức thì 24/7, Đội phản ứng y tế cơ động, Hồi sức tuần hoàn hô hấp kỹ thuật cao, Kiểm soát độc chất ngộ độc cấp';
    } else if (nameLower.includes('phụ sản') || nameLower.includes('sản khoa')) {
      intro =
        'Khoa Phụ Sản là địa chỉ vàng đồng hành cùng thiên chức làm mẹ thiêng liêng và chăm sóc toàn diện sức khỏe phụ nữ. Khoa cung cấp trọn gói dịch vụ từ theo dõi thai kỳ định kỳ, sinh thường, sinh mổ không đau bảo toàn thẩm mỹ cho tới điều trị nội ngoại phụ khoa chuyên sâu, mang lại cảm giác ấm áp, an lành tối đa cho mẹ và bé.';
      highlightsStr =
        'Thai sản trọn gói yêu thương, Giảm đau sản khoa không đau kỹ thuật mới, Phẫu thuật nội soi phụ khoa tiên tiến, Tầm soát ung thư cổ tử cung sớm';
    } else if (nameLower.includes('nhi')) {
      intro =
        'Khoa Nhi đem lòng mẹ thầy thuốc để vỗ về nụ cười con trẻ, chuyên khám, chẩn đoán và điều trị nội khoa toàn diện cho trẻ sơ sinh và trẻ nhỏ dưới 16 tuổi. Không gian khoa được thiết kế sinh động giảm thiểu áp lực lý tính bệnh viện; các bác sĩ thấu hiểu dặn dò tỉ mỉ phối hợp dinh dưỡng hỗ trợ tăng miễn dịch thể lực tối đa cho các bé.';
      highlightsStr =
        'Điều trị nhi khoa thân thiện, Tư vấn dinh dưỡng và chiều cao tối ưu, Sàng lọc sơ sinh & tiêm chủng nâng cao, Phác đồ hạn chế kháng sinh';
    } else if (nameLower.includes('răng') || nameLower.includes('hàm') || nameLower.includes('nha khoa')) {
      intro =
        'Khoa Răng Hàm Mặt đem lại nụ cười rạng ngời và sức khỏe răng miệng vững bền cho cả gia đình. Với sự hỗ trợ đắc lực từ ghế nha thông minh tích hợp X-Quang kỹ thuật số tại chỗ, khoa tiến hành từ điều trị nội nha chất lượng cao, nhổ răng khôn không sưng đau bằng sóng siêu âm đến kỹ thuật phục hình răng thẩm mỹ bảo tồn.';
      highlightsStr =
        'Nha khoa phục hình thẩm mỹ, Nhổ răng siêu âm không sưng đau, Điều trị tủy nội nha không đau, Chỉnh nha niềng răng chuyên môn sâu';
    } else if (nameLower.includes('tim mạch') || nameLower.includes('nội tim')) {
      intro =
        'Khoa Nội Tim Mạch chuyên sâu thăm khám chẩn đoán nâng cao và quản lý phục hồi dứt điểm bệnh lý tăng huyết áp, bệnh mạch vành, suy tim, rối loạn nhịp tim đột ngột. Khoa ứng dụng các giải pháp điện tâm đồ, siêu âm Doppler tim màu chẩn đoán chuẩn xác dọn đường hồi phục sức khỏe tim mạch chất lượng dài lâu.';
      highlightsStr =
        'Tầm soát xơ vữa mạch máu sớm, Holter ECG theo dõi liên tục 24h, Quản lý huyết áp suy tim toàn diện, Siêu âm tim Doppler chất lượng cao';
    } else if (nameLower.includes('tai mũi họng') || nameLower.includes('mũi họng')) {
      intro =
        'Khoa Tai Mũi Họng phụ trách chẩn đoán nội soi, điều trị bảo tồn và phẫu thuật hệ hô hấp trên cho mọi lứa tuổi học đường lẫn trung niên. Khoa được trang bị dàn máy nội soi ống mềm Olympus siêu mỏng định vị chuẩn xác ổ tổn thương viêm xoang, polyp thanh quản và thực hiện cắt amidan Plasma phục hồi nhanh không chảy máu.';
      highlightsStr =
        'Nội soi ống mềm Olympus sắc nét, Cắt Amidan Plasma nhanh phục hồi, Điều trị viêm tai giữa dứt điểm, Rửa xoang mũi công nghệ không buốt';
    } else if (nameLower.includes('tiêu hóa') || nameLower.includes('gan mật')) {
      intro =
        'Khoa Nội Tiêu Hóa chuyên tầm soát sâu bệnh lý thực quản, dạ dày, tá tràng, đại tràng và mật tụy. Sử dụng dây soi HD phóng đại có nhuộm màu ảo giúp phát hiện mầm mống ung thư sớm tức thì; đồng thời điều trị xuất sắc các bệnh lý loét dạ dày nhiễm vi khuẩn HP, xơ gan nội khoa bằng phác đồ chuẩn y khoa quốc tế.';
      highlightsStr =
        'Nội soi tiêu hóa chuẩn NBI không đau, Tầm soát ung thư đường tiêu hóa rất sớm, Phao cứu sinh xuất huyết dạ dày, Điều trị triệt để vi khuẩn HP';
    } else if (nameLower.includes('ngoại tổng hợp') || nameLower.includes('ngoại khoa') || nameLower.includes('mổ')) {
      intro =
        'Khoa Ngoại Tổng Hợp hoạt động với sứ mệnh ứng dụng tối đa kỹ thuật ngoại khoa hiện đại xâm lấn tối thiểu giúp người bệnh phục hồi an toàn trong thời gian ngắn nhất. Khoa có dàn phẫu thuật nội soi sắc nét thực hiện xuất sắc ca mổ ruột thừa, sỏi mật, thoát vị bẹn, trĩ bằng phương pháp Longo nhẹ nhàng không đau chịu ít di chứng.';
      highlightsStr =
        'Phẫu thuật mổ nội soi xâm lấn tối thiểu, Cắt trĩ bằng phương pháp Longo không đau, Phòng mổ vô khuẩn tuyệt đối áp lực dương, Phục hồi vết mổ thẩm mỹ cao';
    } else if (nameLower.includes('xét nghiệm') || nameLower.includes('hóa sinh')) {
      intro =
        'Khoa Xét Nghiệm đóng vai trò trung tâm phân tích cận lâm sàng cung cấp kết quả sinh hóa, huyết học, miễn dịch, đông máu và vi sinh với độ tin cậy tuyệt đối. Khoa tuân thủ khắt khe hệ thống kiểm chuẩn chất lượng đạt chuẩn quốc tế, giúp các phân khoa lâm sàng có cơ sở chẩn đoán đúng hướng cứu sống người bệnh kịp thời.';
      highlightsStr =
        'Kết quả siêu tốc chuẩn xác tuyệt đối, Hệ thống máy phân tích tự động Beckman Coulter, Xét nghiệm tầm soát ung thư đa chỉ số, Quản lý mã vạch tránh sai sót hồ sơ';
    } else if (nameLower.includes('mắt') || nameLower.includes('nhãn khoa')) {
      intro =
        'Khoa Mắt chuyên tâm mang lại nguồn ánh sáng rạng rỡ và bảo vệ thị lực tinh anh cho mọi lứa tuổi trong xã hội. Sở hữu trang thiết bị khám khúc xạ tự động thế hệ mới, soi đáy mắt kỹ thuật số định vị cao, khoa chữa trị tổn thương bề mặt nhãn cầu hiệu quả và phẫu thuật lấy thủy tinh thể mờ đục trả lại góc nhìn tươi đẹp.';
      highlightsStr =
        'Đo khúc xạ học đường tự động chuẩn xác, Soi đáy mắt kỹ thuật số sâu tầm soát võng mạc, Điều trị phẫu thuật đục thủy tinh thể, Trị liệu khô mắt giác mạc dứt điểm';
    } else {
      intro = `Chuyên khoa ${deptName} của Bệnh viện Đa khoa Thủy Nguyên tự hào là tập thể y khoa dạn dày kinh nghiệm, tận tụy hết mình vì lợi ích và sức khỏe an lành của nhân dân. Khoa chuyên sâu chẩn đoán, đưa ra phác đồ phòng ngừa điều trị kết hợp phục hồi chất lượng cao và liên tục chuyển giao ứng dụng công nghệ lâm sàng mới hỗ trợ tối đa người bệnh.`;
      highlightsStr = `Kỹ thuật chẩn đoán chuyên sâu khoa ${deptName}, Chăm sóc điều trị tận tâm 24h, Cơ sở phòng bệnh sạch đẹp tiện nghi, Tư vấn sức khỏe trọn đời liên phân khoa`;
    }

    if (isEditing) {
      setEditedDeptDescription(intro);
      setEditedDeptHighlights(highlightsStr);
    } else {
      setNewDeptDescription(intro);
      setNewDeptHighlights(highlightsStr);
    }

    showCustomAlert('Đã tự động soạn thảo mô tả giới thiệu và danh sách thế mạnh nổi bật của khoa thành công!', 'success');
  };

  const handleSaveDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return showCustomAlert('Chưa điền tên bác sĩ!', 'error');
    const specialtyObj = departments.find((d) => d.id === docSpecialtyId);
    const defaultImg = 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=200';
    const targetName = docName.trim();

    showCustomConfirm(
      editingDoc ? 'Xác nhận sửa hồ sơ bác sĩ' : 'Xác nhận thêm bác sĩ mới',
      editingDoc
        ? `Bạn có chắc chắn muốn lưu thay đổi hồ sơ bác sĩ "${targetName}" không?`
        : `Bạn có chắc chắn muốn thêm bác sĩ "${targetName}" vào chuyên khoa ${specialtyObj ? specialtyObj.name : 'Khám lâm sàng'} không?`,
      async () => {
        try {
          if (editingDoc) {
            await updateDoctor({
              ...editingDoc,
              doctorCode: docCode.trim() || editingDoc.doctorCode,
              name: targetName,
              title: docTitle.trim(),
              specialtyId: docSpecialtyId,
              specialtyName: specialtyObj ? specialtyObj.name : 'Khám lâm sàng',
              experience: docExperience.trim(),
              room: docRoom.trim() || editingDoc.room,
              imageUrl: docImageUrl.trim() || editingDoc.imageUrl || defaultImg,
              workStatus: docWorkStatus,
            });
            showCustomAlert('Cập nhật hồ sơ & trạng thái bác sĩ thành công!', 'success');
          } else {
            await addDoctor({
              doctorCode: docCode.trim() || `BS${101 + doctors.length}`,
              name: targetName,
              title: docTitle.trim(),
              specialtyId: docSpecialtyId,
              specialtyName: specialtyObj ? specialtyObj.name : 'Khám lâm sàng',
              experience: docExperience.trim(),
              rating: 4.8,
              imageUrl: docImageUrl.trim() || defaultImg,
              room: docRoom.trim(),
              workStatus: docWorkStatus,
            });
            showCustomAlert('Thêm bác sĩ mới thành công!', 'success');
          }

          setEditingDoc(null);
          clearDoctorForm();
        } catch (err: any) {
          showCustomAlert(err?.message || 'Không thể lưu hồ sơ bác sĩ. Vui lòng thử lại.', 'error');
        }
      },
      'primary'
    );
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accUsername.trim()) return showCustomAlert('Vui lòng nhập tên tài khoản!', 'error');
    if (!accFullName.trim()) return showCustomAlert('Vui lòng nhập họ và tên!', 'error');
    if (accRole === 'Patient') {
      const targetPhone = accPhone.trim() || accUsername.trim();
      const phoneErr = validatePhoneFlexible(targetPhone);
      if (phoneErr) return showCustomAlert(phoneErr, 'error');
    } else if (accPhone.trim()) {
      const phoneErr = validatePhoneFlexible(accPhone);
      if (phoneErr) return showCustomAlert(phoneErr, 'error');
    }

    if (accCccd.trim()) {
      const cccdErr = validateIdentityFlexible(accCccd, false);
      if (cccdErr) return showCustomAlert(cccdErr, 'error');
    }
    if (accInsurance.trim()) {
      const bhytErr = validateBhyt(accInsurance, false);
      if (bhytErr) return showCustomAlert(bhytErr, 'error');
    }

    const nextUsername =
      accRole === 'Patient' && accPhone.trim()
        ? accPhone.trim()
        : accUsername.trim();
    const duplicate = accounts.some(
      (a) =>
        a.id !== editingAcc?.id &&
        (a.username.toLowerCase() === nextUsername.toLowerCase() ||
          (accRole === 'Patient' &&
            a.phone &&
            a.phone.toLowerCase() === (accPhone.trim() || nextUsername).toLowerCase()))
    );
    if (duplicate) {
      return showCustomAlert('Tên đăng nhập hoặc số điện thoại này đã được tài khoản khác sử dụng!', 'error');
    }

    const isPasswordChanged = editingAcc ? accPassword.trim() !== (editingAcc.password || '') : true;
    if (!editingAcc || isPasswordChanged) {
      const pwErr = validatePassword(accPassword);
      if (pwErr) return showCustomAlert(pwErr, 'error');
    }

    showCustomConfirm(
      editingAcc ? 'Xác nhận sửa tài khoản' : 'Xác nhận cấp tài khoản mới',
      editingAcc
        ? `Bạn có chắc chắn muốn lưu thay đổi tài khoản "${accFullName.trim()}" (${nextUsername}) không?`
        : `Bạn có chắc chắn muốn tạo tài khoản "${accFullName.trim()}" (${nextUsername}) với vai trò ${accRole} không?`,
      async () => {
        try {
          if (editingAcc) {
            await updateUserAccount({
              ...editingAcc,
              username: nextUsername,
              fullName: accFullName.trim(),
              role: accRole,
              phone: accPhone.trim() || nextUsername,
              email: accEmail.trim(),
              dob: accDob.trim() || undefined,
              gender: accGender,
              cccd: accCccd.trim().toUpperCase() || undefined,
              insuranceCode: accInsurance.trim().toUpperCase() || undefined,
              address: accAddress.trim() || undefined,
              specialtyId: accRole === 'Doctor' || accRole === 'Receptionist' ? accSpecialtyId : undefined,
              password: accPassword.trim() || editingAcc.password || 'Benhnhan@123',
            });
            showCustomAlert('Cập nhật tài khoản thành công!', 'success');
          } else {
            await addUserAccount({
              username: nextUsername,
              fullName: accFullName.trim(),
              role: accRole,
              phone: accPhone.trim() || nextUsername,
              email: accEmail.trim(),
              dob: accDob.trim() || undefined,
              gender: accGender,
              cccd: accCccd.trim().toUpperCase() || undefined,
              insuranceCode: accInsurance.trim().toUpperCase() || undefined,
              address: accAddress.trim() || undefined,
              specialtyId: accRole === 'Doctor' || accRole === 'Receptionist' ? accSpecialtyId : undefined,
              status: 'Active',
              password: accPassword.trim(),
            });
            showCustomAlert('Thêm tài khoản thành công!', 'success');
          }

          setEditingAcc(null);
          clearAccountForm();
        } catch (err: any) {
          showCustomAlert(err?.message || 'Không thể lưu tài khoản. Vui lòng thử lại.', 'error');
        }
      },
      'primary'
    );
  };

  const handleToggleAccStatus = (acc: UserAccount) => {
    const updatedStatus = acc.status === 'Active' ? ('Locked' as const) : ('Active' as const);
    const actionLabel = updatedStatus === 'Locked' ? 'Khóa' : 'Mở khóa';
    showCustomConfirm(
      `Xác nhận ${actionLabel.toLowerCase()} tài khoản`,
      `Bạn có chắc chắn muốn ${actionLabel.toLowerCase()} tài khoản "${acc.fullName}" (${acc.username}) không?`,
      async () => {
        try {
          await updateUserAccount({ ...acc, status: updatedStatus });
          showCustomAlert(`Đã đổi trạng thái tài khoản: ${acc.fullName}`, 'info');
        } catch (err: any) {
          showCustomAlert(err?.message || 'Không thể đổi trạng thái tài khoản.', 'error');
        }
      },
      updatedStatus === 'Locked' ? 'danger' : 'primary'
    );
  };

  const clearDoctorForm = () => {
    setDocName('');
    setDocCode('');
    setDocTitle('');
    setDocSpecialtyId('noi-tong-hop');
    setDocExperience('');
    const defaultRooms = getDepartmentRooms('noi-tong-hop');
    setDocRoom(defaultRooms[0] || '');
    setIsCustomDocRoom(defaultRooms.length === 0);
    setDocImageUrl('');
    setDocWorkStatus('Đang làm việc');
  };

  const handleInsertNewsImageMarker = (indexOneBased: number) => {
    const marker = `[IMG:${indexOneBased}]`;
    const textarea = newsContentRef.current;
    if (!textarea) {
      setNewsContent((prev) => (prev ? `${prev}\n\n${marker}` : marker));
      return;
    }
    const start = textarea.selectionStart ?? newsContent.length;
    const end = textarea.selectionEnd ?? newsContent.length;
    const before = newsContent.slice(0, start);
    const after = newsContent.slice(end);
    const needsLeadingNewline = before.length > 0 && !before.endsWith('\n') ? '\n\n' : '';
    const needsTrailingNewline = after.length > 0 && !after.startsWith('\n') ? '\n\n' : '';
    const updated = `${before}${needsLeadingNewline}${marker}${needsTrailingNewline}${after}`;
    setNewsContent(updated);
    showCustomAlert(`Đã chèn thẻ ảnh ${marker} vào nội dung bài viết.`, 'info');
  };

  const handleSaveNews = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsTitle.trim()) return showCustomAlert('Vui lòng nhập tiêu đề bài viết!', 'error');
    if (!newsContent.trim()) return showCustomAlert('Vui lòng nhập nội dung bài viết!', 'error');

    const payload: NewsArticle = {
      id: editingNews?.id || `news-${Date.now()}`,
      title: newsTitle.trim(),
      category: newsCategory,
      author: newsAuthor.trim() || 'Ban Biên Tập Y Khoa - BVĐK Thủy Nguyên',
      summary: newsSummary.trim() || (newsContent.length > 150 ? newsContent.slice(0, 150) + '...' : newsContent),
      content: newsContent.trim(),
      publishDate: editingNews?.publishDate || new Date().toLocaleDateString('vi-VN'),
      readTime: editingNews?.readTime || `${Math.max(2, Math.ceil(newsContent.split(' ').length / 150))} phút đọc`,
      imageUrl:
        newsImageUrl.trim() ||
        'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=900',
      views: editingNews?.views ?? 0,
      likes: editingNews?.likes ?? 0,
      shares: editingNews?.shares ?? 0,
      galleryImages: newsGalleryImages.filter((img) => img.url?.trim()),
    };

    showCustomConfirm(
      editingNews ? 'Xác nhận sửa bài viết' : 'Xác nhận đăng bài viết mới',
      editingNews
        ? `Bạn có chắc chắn muốn lưu cập nhật bài viết "${payload.title}" không?`
        : `Bạn có chắc chắn muốn đăng bài viết mới "${payload.title}" lên trang Tin tức không?`,
      async () => {
        try {
          if (editingNews) {
            await updateNewsArticle(payload);
            showCustomAlert('Cập nhật bài viết thành công!', 'success');
          } else {
            await addNewsArticle(payload);
            showCustomAlert('Thêm bài viết mới thành công!', 'success');
          }

          clearNewsForm();
        } catch (err: any) {
          showCustomAlert(err?.message || 'Không thể lưu bài viết. Vui lòng thử lại.', 'error');
        }
      },
      'primary'
    );
  };

  const clearNewsForm = () => {
    setEditingNews(null);
    setNewsTitle('');
    setNewsCategory('tin-tuc');
    setNewsAuthor('');
    setNewsSummary('');
    setNewsContent('');
    setNewsImageUrl('');
    setNewsGalleryImages([]);
  };

  const handleSaveHospitalContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneHotline.trim() || !phoneEmergency.trim() || !emailSupport.trim() || !addressClinic.trim()) {
      return showCustomAlert('Vui lòng nhập đầy đủ thông tin liên hệ!', 'error');
    }

    showCustomConfirm(
      'Xác nhận sửa thông tin liên hệ',
      'Bạn có chắc chắn muốn lưu cập nhật số Hotline, Cấp cứu, Email và Địa chỉ bệnh viện không?',
      async () => {
        try {
          await updateHospitalContact({
            hotline: phoneHotline.trim(),
            emergency: phoneEmergency.trim(),
            email: emailSupport.trim(),
            address: addressClinic.trim(),
          });
          showCustomAlert('Cập nhật thông tin liên hệ bệnh viện thành công!', 'success');
        } catch (err: any) {
          showCustomAlert(err?.message || 'Không thể cập nhật thông tin liên hệ.', 'error');
        }
      },
      'primary'
    );
  };

  const clearAccountForm = () => {
    setAccUsername('');
    setAccPassword('');
    setAccFullName('');
    setAccRole('Patient');
    setAccPhone('');
    setAccEmail('');
    setAccDob('');
    setAccGender('Nam');
    setAccCccd('');
    setAccInsurance('');
    setAccAddress('');
    setAccSpecialtyId('');
  };

  const filteredDoctors = doctors.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(docSearchQuery.toLowerCase()) ||
      doc.title.toLowerCase().includes(docSearchQuery.toLowerCase()) ||
      doc.specialtyName.toLowerCase().includes(docSearchQuery.toLowerCase()) ||
      (doc.doctorCode || '').toLowerCase().includes(docSearchQuery.toLowerCase());
    const matchesDept = !docFilterDeptId || doc.specialtyId === docFilterDeptId;
    const matchesStatus = !docFilterStatus || (doc.workStatus || 'Đang làm việc') === docFilterStatus;
    return matchesSearch && matchesDept && matchesStatus;
  });

  const navGroups: Array<{
    groupTitle: string;
    items: Array<{
      id: AdminTabId;
      label: string;
      description: string;
      icon: React.ComponentType<{ size?: number; className?: string }>;
      count?: number;
    }>;
  }> = [
    {
      groupTitle: 'Tổng quan & Điều hành',
      items: [
        {
          id: 'stats',
          label: 'Báo cáo & Thống kê',
          description: 'Thống kê lượt đăng ký khám, năng suất lịch trực & xuất CSV/PDF',
          icon: BarChart3,
        },
        {
          id: 'schedules',
          label: 'Lịch trực & Ca khám',
          description: 'Quản lý ca trực, phòng khám, định mức và xem chi tiết ca',
          icon: CalendarClock,
          count: schedules.length,
        },
        {
          id: 'patients',
          label: 'Tìm kiếm Bệnh nhân',
          description: 'Tra cứu thông tin bệnh nhân, CCCD, BHYT và lịch sử đăng ký khám',
          icon: UserSearch,
        },
      ],
    },
    {
      groupTitle: 'Nhân sự & Cơ sở y tế',
      items: [
        {
          id: 'doctors',
          label: 'Quản lý Bác sĩ',
          description: 'Hồ sơ đội ngũ, chuyên khoa, phòng trực & tình trạng làm việc',
          icon: Stethoscope,
          count: doctors.length,
        },
        {
          id: 'departments',
          label: 'Quản lý Chuyên khoa',
          description: 'Danh mục khoa lâm sàng, mô tả giới thiệu và thế mạnh nổi bật',
          icon: Building2,
          count: departments.length,
        },
        {
          id: 'accounts',
          label: 'Tài khoản & Phân quyền',
          description: 'Cấp tài khoản, phân vai trò và kiểm soát trạng thái truy cập',
          icon: Users,
          count: accounts.length,
        },
      ],
    },
    {
      groupTitle: 'Nội dung & Cấu hình',
      items: [
        {
          id: 'cms',
          label: 'Trang Chủ & Giới Thiệu',
          description: 'Chỉnh sửa toàn bộ mục hiển thị trên Trang Chủ và Trang Giới Thiệu',
          icon: LayoutTemplate,
        },
        {
          id: 'news',
          label: 'Bài viết & Tin tức',
          description: 'Đăng tải thông báo BHYT, hoạt động bệnh viện và y học thường thức',
          icon: Newspaper,
          count: newsArticles.length,
        },
        {
          id: 'contact',
          label: 'Liên hệ & Hotline',
          description: 'Cập nhật tổng đài CSKH, đường dây nóng cấp cứu 24/7 và email',
          icon: Phone,
        },
      ],
    },
  ];

  const activeNavMeta =
    navGroups.flatMap((g) => g.items).find((item) => item.id === activeAdminTab) || navGroups[0].items[0];

  return (
    <div className="space-y-6 text-left">
      {/* Spacious Workspace Header Banner */}
      <div className="print:hidden bg-gradient-to-r from-slate-900 via-teal-950 to-emerald-950 p-6 md:p-8 rounded-2xl text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-300">
            <Shield size={16} />
            <span>Trung Tâm Điều Hành Quản Trị · Bệnh Viện Đa Khoa Thủy Nguyên</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
            {activeNavMeta.label}
          </h2>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            {activeNavMeta.description}
          </p>
        </div>

        {/* Live Executive Snapshot (Clickable Quick Shortcuts) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveAdminTab('doctors')}
            className="bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl px-4 py-3 text-left transition-colors cursor-pointer"
          >
            <span className="text-[11px] text-slate-300 block">Bác sĩ</span>
            <strong className="text-lg font-extrabold text-white">{doctors.length}</strong>
          </button>
          <button
            type="button"
            onClick={() => setActiveAdminTab('schedules')}
            className="bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl px-4 py-3 text-left transition-colors cursor-pointer"
          >
            <span className="text-[11px] text-slate-300 block">Ca trực</span>
            <strong className="text-lg font-extrabold text-emerald-300">{schedules.length}</strong>
          </button>
          <button
            type="button"
            onClick={() => setActiveAdminTab('patients')}
            className="bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl px-4 py-3 text-left transition-colors cursor-pointer"
          >
            <span className="text-[11px] text-slate-300 block">Lượt đặt khám</span>
            <strong className="text-lg font-extrabold text-teal-200">{bookings.length}</strong>
          </button>
          <button
            type="button"
            onClick={() => setActiveAdminTab('stats')}
            className="bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl px-4 py-3 text-left transition-colors cursor-pointer"
          >
            <span className="text-[11px] text-slate-300 block">Chờ duyệt</span>
            <strong className="text-lg font-extrabold text-amber-300">
              {bookings.filter((b) => b.status === 'Pending').length}
            </strong>
          </button>
        </div>
      </div>

      {/* Full-Width Single-Column Workspace */}
      <div className="space-y-5 pb-24">
        {/* Refined Fixed-Top Admin Navigation Bar (Always visible, no minimize/maximize) */}
        <nav
          aria-label="Menu quản trị"
          className="sticky top-[68px] z-30 print:hidden bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-2 shadow-sm"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-1.5">
            {navGroups.flatMap((g) => g.items).map((item) => {
              const Icon = item.icon;
              const isActive = activeAdminTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`admin-nav-${item.id}`}
                  type="button"
                  onClick={() => setActiveAdminTab(item.id)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-1.5 transition-all cursor-pointer text-left border ${
                    isActive
                      ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                      : 'bg-slate-50/80 border-transparent text-slate-700 hover:bg-slate-100 hover:border-slate-200 hover:text-teal-700'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon
                      size={15}
                      className={isActive ? 'text-white shrink-0' : 'text-slate-400 shrink-0'}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md shrink-0 tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-slate-600 border border-slate-200/80'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Full-Width Main Content Viewport */}
        <div className="w-full space-y-5">

          {/* 1. STATISTICS & EXPORT */}
          {activeAdminTab === 'stats' && <AdminStatsPanel onNotify={showCustomAlert} />}

          {/* 2. DETAILED SCHEDULES & SHIFTS */}
          {activeAdminTab === 'schedules' && (
            <AdminSchedulesPanel
              onNotify={showCustomAlert}
              onConfirm={showCustomConfirm}
              onViewScheduleDetail={onViewScheduleDetail}
              onViewFullTable={onViewFullSchedulesTable}
            />
          )}

          {/* 3. HOME & INTRO CMS */}
          {activeAdminTab === 'cms' && (
            <AdminCmsPanel onNotify={showCustomAlert} onConfirm={showCustomConfirm} />
          )}

          {/* 4. DOCTORS MANAGEMENT (WITH WORK STATUS) */}
          {activeAdminTab === 'doctors' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 animate-fadeIn">
              {/* List Doctors */}
              <div className="xl:col-span-8 bg-white p-6 border border-slate-200 rounded-2xl shadow-sm space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Danh sách Bác sĩ ({filteredDoctors.length}/{doctors.length})
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Cập nhật hồ sơ chuyên môn, phòng khám và tình trạng làm việc trực tiếp.
                    </p>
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
                        placeholder="Tìm tên, mã BS..."
                        value={docSearchQuery}
                        onChange={(e) => setDocSearchQuery(e.target.value)}
                        className="pl-8 pr-3 py-2 text-xs border border-slate-200 bg-slate-50 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 w-44"
                      />
                    </div>
                    <select
                      value={docFilterDeptId}
                      onChange={(e) => setDocFilterDeptId(e.target.value)}
                      className="px-3 py-2 text-xs border border-slate-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700 font-medium"
                    >
                      <option value="">Tất cả chuyên khoa</option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={docFilterStatus}
                      onChange={(e) => setDocFilterStatus(e.target.value)}
                      className="px-3 py-2 text-xs border border-slate-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-700 font-medium"
                    >
                      <option value="">Tất cả tình trạng</option>
                      {DOCTOR_WORK_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Quick Status Summary Strip */}
                <div className="flex flex-wrap gap-2 text-xs">
                  {DOCTOR_WORK_STATUSES.map((st) => {
                    const cnt = doctors.filter((d) => (d.workStatus || 'Đang làm việc') === st).length;
                    if (cnt === 0) return null;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setDocFilterStatus(docFilterStatus === st ? '' : st)}
                        className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer transition-all ${getWorkStatusStyle(st)} ${
                          docFilterStatus === st ? 'ring-2 ring-teal-500' : ''
                        }`}
                      >
                        {st}: {cnt}
                      </button>
                    );
                  })}
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto overflow-y-auto max-h-[540px] custom-scrollbar-panel">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase border-b border-slate-200 sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
                      <tr>
                        <th className="py-2.5 px-2.5">Mã BS</th>
                        <th className="py-2.5 px-2.5">Bác sĩ &amp; Chức danh</th>
                        <th className="py-2.5 px-2.5">Chuyên khoa / Phòng</th>
                        <th className="py-2.5 px-2.5">Tình trạng</th>
                        <th className="py-2.5 px-2.5 text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {filteredDoctors.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-slate-400">
                            Không tìm thấy bác sĩ phù hợp với điều kiện lọc.
                          </td>
                        </tr>
                      ) : (
                        filteredDoctors.map((d) => {
                          const currentStatus: DoctorWorkStatus = d.workStatus || 'Đang làm việc';
                          return (
                            <tr key={d.id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-2.5 font-mono font-bold text-slate-700">
                                {d.doctorCode || 'BS101'}
                              </td>
                              <td className="py-2.5 px-2.5">
                                <div className="flex items-center gap-2.5">
                                  <img
                                    src={
                                      d.imageUrl ||
                                      'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=200'
                                    }
                                    alt={d.name}
                                    referrerPolicy="no-referrer"
                                    className="w-9 h-9 object-cover rounded-full border border-slate-200 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <strong className="block text-slate-900 font-bold text-xs sm:text-sm">
                                      {d.name}
                                    </strong>
                                    <span className="text-[11px] text-slate-500 block">{d.title}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 px-2.5">
                                <span className="font-semibold text-teal-700 block">
                                  {d.specialtyName}
                                </span>
                                {(() => {
                                  const deptRooms = getDepartmentRooms(d.specialtyId);
                                  const roomChoices = d.room && !deptRooms.includes(d.room)
                                    ? [d.room, ...deptRooms]
                                    : deptRooms;
                                  return roomChoices.length > 0 ? (
                                    <select
                                      value={d.room || ''}
                                      onChange={(e) => {
                                        const nextRoom = e.target.value;
                                        showCustomConfirm(
                                          'Xác nhận chuyển phòng khám',
                                          `Bạn có chắc chắn muốn chuyển "${d.name}" sang "${nextRoom || 'Chưa chọn phòng'}" không?`,
                                          async () => {
                                            await updateDoctor({ ...d, room: nextRoom });
                                            showCustomAlert(
                                              `Đã chuyển "${d.name}" sang "${nextRoom}".`,
                                              'success'
                                            );
                                          },
                                          'primary'
                                        );
                                      }}
                                      className="mt-1 px-2 py-1 bg-slate-100 hover:bg-slate-200/70 border border-slate-200 rounded-lg text-[11px] font-mono text-slate-700 max-w-[165px] w-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500"
                                      title="Chọn nhanh phòng khám thuộc khoa"
                                    >
                                      {!d.room && <option value="">-- Chọn phòng --</option>}
                                      {roomChoices.map((rm) => (
                                        <option key={rm} value={rm}>
                                          {rm}
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <span className="inline-block mt-1 px-2 py-0.5 bg-slate-100 rounded text-[11px] font-mono text-slate-600">
                                      {d.room || 'Phòng trực'}
                                    </span>
                                  );
                                })()}
                              </td>
                              <td className="py-2.5 px-2.5">
                                <select
                                  value={currentStatus}
                                  onChange={(e) => {
                                    const nextStatus = e.target.value as DoctorWorkStatus;
                                    showCustomConfirm(
                                      'Xác nhận đổi tình trạng làm việc',
                                      `Bạn có chắc chắn muốn đổi tình trạng làm việc của "${d.name}" sang "${nextStatus}" không?`,
                                      async () => {
                                        await updateDoctor({ ...d, workStatus: nextStatus });
                                        showCustomAlert(
                                          `Đã đổi tình trạng "${d.name}" sang "${nextStatus}".`,
                                          'success'
                                        );
                                      },
                                      'primary'
                                    );
                                  }}
                                  className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500 max-w-[140px] ${getWorkStatusStyle(
                                    currentStatus
                                  )}`}
                                >
                                  {DOCTOR_WORK_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2.5 px-2.5 text-center">
                                <div className="flex justify-center items-center gap-1 flex-wrap">
                                  <button
                                    id={`edit-doc-${d.id}`}
                                    type="button"
                                    onClick={() => {
                                      setEditingDoc(d);
                                      setDocName(d.name);
                                      setDocCode(d.doctorCode || '');
                                      setDocTitle(d.title);
                                      setDocSpecialtyId(d.specialtyId);
                                      setDocExperience(d.experience);
                                      const deptRooms = getDepartmentRooms(d.specialtyId);
                                      setDocRoom(d.room || deptRooms[0] || '');
                                      setIsCustomDocRoom(
                                        Boolean(d.room) && !deptRooms.includes(d.room || '')
                                      );
                                      setDocImageUrl(d.imageUrl || '');
                                      setDocWorkStatus(d.workStatus || 'Đang làm việc');
                                    }}
                                    className="text-teal-700 hover:bg-teal-50 p-2 rounded-lg transition-colors cursor-pointer"
                                    title="Sửa bác sĩ"
                                  >
                                    <Edit3 size={15} />
                                  </button>
                                  <button
                                    id={`delete-doc-${d.id}`}
                                    type="button"
                                    onClick={() => {
                                      showCustomConfirm(
                                        'Xác nhận xóa bác sĩ',
                                        `Bạn có đồng ý xóa bác sĩ "${d.name}" khỏi danh mục quản lý của bệnh viện hay không?`,
                                        async () => {
                                          await deleteDoctor(d.id);
                                          showCustomAlert(`Đã xóa bác sĩ ${d.name} thành công.`, 'success');
                                        }
                                      );
                                    }}
                                    className="text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition-colors cursor-pointer"
                                    title="Xóa"
                                  >
                                    <Trash2 size={15} />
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

              {/* Form Add/Edit Doctors */}
              <div className="xl:col-span-4 bg-white p-6 border border-slate-200 rounded-2xl shadow-sm">
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-4 border-b border-slate-100 pb-3 flex items-center gap-2">
                  <Stethoscope size={17} className="text-teal-600" />
                  <span>{editingDoc ? 'Cập Nhật Hồ Sơ Bác Sĩ' : 'Thêm Bác Sĩ Mới'}</span>
                </h3>

                <form onSubmit={handleSaveDoctor} className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Họ và tên bác sĩ *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: BSCKI. Nguyễn Thị Lệ"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 block">Mã số bác sĩ *</label>
                      <input
                        type="text"
                        required
                        placeholder="VD: BS101"
                        value={docCode}
                        onChange={(e) => setDocCode(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono uppercase bg-slate-50 font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 block">Tình trạng làm việc *</label>
                      <select
                        value={docWorkStatus}
                        onChange={(e) => setDocWorkStatus(e.target.value as DoctorWorkStatus)}
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        {DOCTOR_WORK_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Chức danh / Học hàm *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Trưởng khoa Nhi"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Khoa chuyên môn *</label>
                    <select
                      value={docSpecialtyId}
                      onChange={(e) => {
                        const nextDeptId = e.target.value;
                        setDocSpecialtyId(nextDeptId);
                        const nextRooms = getDepartmentRooms(nextDeptId);
                        if (nextRooms.length > 0) {
                          if (!docRoom || !nextRooms.includes(docRoom)) {
                            setDocRoom(nextRooms[0]);
                          }
                          setIsCustomDocRoom(false);
                        } else {
                          if (!editingDoc) setDocRoom('');
                          setIsCustomDocRoom(true);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Clinic Room Selector filtered by selected department */}
                  {(() => {
                    const availableDeptRooms = getDepartmentRooms(docSpecialtyId);
                    const currentDeptObj = departments.find((d) => d.id === docSpecialtyId);
                    const selectValue = isCustomDocRoom
                      ? '__custom__'
                      : availableDeptRooms.includes(docRoom)
                      ? docRoom
                      : docRoom
                      ? '__custom__'
                      : '';

                    return (
                      <div className="space-y-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <div className="flex items-center justify-between gap-2">
                          <label className="font-bold text-slate-700 flex items-center gap-1.5">
                            <DoorOpen size={14} className="text-teal-600" />
                            <span>Phòng khám theo khoa *</span>
                          </label>
                          {currentDeptObj && (
                            <button
                              type="button"
                              onClick={() => {
                                setManagingRoomsDept(currentDeptObj);
                                setRoomDraftInput('');
                                setRenamingRoomOld(null);
                              }}
                              className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                            >
                              + Quản lý phòng khoa này
                            </button>
                          )}
                        </div>

                        {availableDeptRooms.length > 0 && (
                          <select
                            value={selectValue}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__custom__') {
                                setIsCustomDocRoom(true);
                              } else {
                                setIsCustomDocRoom(false);
                                setDocRoom(val);
                              }
                            }}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold text-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                          >
                            <option value="">-- Chọn nhanh phòng khám của khoa --</option>
                            {availableDeptRooms.map((rm) => (
                              <option key={rm} value={rm}>
                                {rm}
                              </option>
                            ))}
                            <option value="__custom__">+ Tự nhập tên phòng khác...</option>
                          </select>
                        )}

                        {availableDeptRooms.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {availableDeptRooms.map((rm) => {
                              const isSelected = !isCustomDocRoom && docRoom === rm;
                              return (
                                <button
                                  key={rm}
                                  type="button"
                                  onClick={() => {
                                    setIsCustomDocRoom(false);
                                    setDocRoom(rm);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                                      : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400 hover:text-teal-700'
                                  }`}
                                >
                                  {rm}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {(isCustomDocRoom ||
                          availableDeptRooms.length === 0 ||
                          (Boolean(docRoom) && !availableDeptRooms.includes(docRoom))) && (
                          <input
                            type="text"
                            required
                            placeholder="VD: Phòng khám 205 – Tầng 2 nhà G"
                            value={docRoom}
                            onChange={(e) => setDocRoom(e.target.value)}
                            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-teal-700 font-bold focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                        )}
                      </div>
                    );
                  })()}

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Kinh nghiệm tóm lược</label>
                    <textarea
                      rows={2}
                      placeholder="Hơn 10 năm kinh nghiệm nội soi Tai Mũi Họng..."
                      value={docExperience}
                      onChange={(e) => setDocExperience(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <ImageUploadField
                    label="Ảnh đại diện Bác sĩ"
                    value={docImageUrl}
                    onChange={setDocImageUrl}
                    previewAspect="avatar"
                    maxDimension={600}
                    maxBytes={90 * 1024}
                    placeholder="https://images.unsplash.com/..."
                  />

                  <div className="flex gap-2 pt-2">
                    <button
                      id="doctor-save-btn"
                      type="submit"
                      className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer flex justify-center items-center gap-1.5 transition-colors"
                    >
                      <Plus size={15} />
                      <span>{editingDoc ? 'Lưu cập nhật' : 'Thêm bác sĩ'}</span>
                    </button>
                    {editingDoc && (
                      <button
                        onClick={() => {
                          setEditingDoc(null);
                          clearDoctorForm();
                        }}
                        type="button"
                        className="px-4 py-3 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-xl cursor-pointer"
                      >
                        Hủy
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* 6. USER ACCOUNTS CRUD PANEL */}
          {activeAdminTab === 'accounts' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 animate-fadeIn">
              <div className="xl:col-span-8 bg-white p-6 border border-slate-200 rounded-2xl shadow-sm space-y-5">
                <div className="flex flex-col gap-3 border-b border-slate-100 pb-4">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        Tài khoản thành viên &amp; Nhân sự ({accounts.length})
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Admin có quyền xem &amp; chỉnh sửa toàn bộ thông tin cá nhân của tất cả bệnh nhân và nhân viên.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0">
                      {[
                        { key: 'All', val: 'Tất cả' },
                        { key: 'Patient', val: 'Bệnh nhân' },
                        { key: 'Doctor', val: 'Bác sĩ' },
                        { key: 'Receptionist', val: 'Lễ tân' },
                        { key: 'Admin', val: 'Quản trị' },
                      ].map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => setAccSubRoleTab(s.key as any)}
                          className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                            accSubRoleTab === s.key
                              ? 'bg-white text-teal-700 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {s.val}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="relative max-w-md">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Tìm theo tên, SĐT, tài khoản, CCCD/HC, BHYT, địa chỉ..."
                      value={accSearchQuery}
                      onChange={(e) => setAccSearchQuery(e.target.value)}
                      className="w-full pl-8.5 pr-3.5 py-2 border border-slate-200 bg-slate-50 focus:bg-white rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto overflow-y-auto text-xs max-h-[600px] custom-scrollbar-panel">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase border-b border-slate-200 sticky top-0 z-10 shadow-[0_1px_0_0_#e2e8f0]">
                      <tr>
                        <th className="py-2.5 px-3">Họ Tên &amp; Tài Khoản</th>
                        <th className="py-2.5 px-3">Thông Tin Cá Nhân</th>
                        <th className="py-2.5 px-3">Vai Trò</th>
                        <th className="py-2.5 px-3">Trạng Thái</th>
                        <th className="py-2.5 px-3 text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {accounts
                        .filter((a) => accSubRoleTab === 'All' || a.role === accSubRoleTab)
                        .filter((a) => {
                          const q = accSearchQuery.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            a.fullName.toLowerCase().includes(q) ||
                            a.username.toLowerCase().includes(q) ||
                            (a.phone || '').toLowerCase().includes(q) ||
                            (a.cccd || '').toLowerCase().includes(q) ||
                            (a.insuranceCode || '').toLowerCase().includes(q) ||
                            (a.email || '').toLowerCase().includes(q) ||
                            (a.address || '').toLowerCase().includes(q)
                          );
                        })
                        .map((a) => (
                          <tr key={a.id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-3 align-top">
                              <strong className="font-bold text-slate-900 block">{a.fullName}</strong>
                              <span className="font-mono text-[11px] text-teal-700 block mt-0.5">{a.username}</span>
                              <span className="font-mono text-[10px] text-slate-400">{a.id}</span>
                            </td>
                            <td className="py-2.5 px-3 align-top text-[11px] text-slate-600 space-y-0.5 min-w-[210px]">
                              <p className="font-mono">
                                SĐT: <strong className="text-slate-800">{a.phone || '—'}</strong>
                              </p>
                              {(a.dob || a.gender) && (
                                <p className="tabular-nums">
                                  {a.gender || '—'} · NS: {a.dob || 'Chưa cập nhật'}
                                </p>
                              )}
                              {(a.cccd || a.insuranceCode) && (
                                <p className="font-mono text-[10px] text-slate-500">
                                  {a.cccd ? `CCCD/HC: ${a.cccd}` : ''}
                                  {a.cccd && a.insuranceCode ? ' · ' : ''}
                                  {a.insuranceCode ? `BHYT: ${a.insuranceCode}` : ''}
                                </p>
                              )}
                              {a.email && <p className="text-slate-400 truncate max-w-[220px]">{a.email}</p>}
                              {a.address && <p className="text-slate-400 truncate max-w-[220px]">{a.address}</p>}
                            </td>
                            <td className="py-2.5 px-3 align-top">
                              <span className="font-semibold px-2 py-0.5 rounded-lg text-[11px] bg-slate-100 text-slate-700 inline-block whitespace-nowrap">
                                {a.role === 'Admin' && 'Quản Trị'}
                                {a.role === 'Doctor' && 'Bác Sĩ'}
                                {a.role === 'Receptionist' && 'Lễ Tân'}
                                {a.role === 'Patient' && 'Bệnh Nhân'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 align-top">
                              <span
                                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold inline-block whitespace-nowrap ${
                                  a.status === 'Active'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                                }`}
                              >
                                {a.status === 'Active' ? 'Đang hoạt động' : 'Đã khóa'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 align-top text-center">
                              <div className="flex justify-center items-center gap-1 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => setViewedAccountDetail(a)}
                                  className="px-2 py-1.5 text-[11px] border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold rounded-lg cursor-pointer inline-flex items-center gap-1"
                                  title="Xem toàn bộ thông tin tài khoản & lịch sử khám"
                                >
                                  <Eye size={12} />
                                  <span>Chi tiết</span>
                                </button>
                                {a.username !== 'admin' && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleAccStatus(a)}
                                    className="px-2.5 py-1.5 text-[11px] border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-lg cursor-pointer"
                                  >
                                    {a.status === 'Active' ? 'Khóa' : 'Mở khóa'}
                                  </button>
                                )}
                                <button
                                  id={`edit-acc-${a.id}`}
                                  type="button"
                                  onClick={() => {
                                    setEditingAcc(a);
                                    setAccUsername(a.username);
                                    setAccPassword(a.password || '');
                                    setAccFullName(a.fullName);
                                    setAccRole(a.role);
                                    setAccPhone(a.phone || '');
                                    setAccEmail(a.email || '');
                                    setAccDob(a.dob || '');
                                    setAccGender(a.gender || 'Nam');
                                    setAccCccd(a.cccd || '');
                                    setAccInsurance(a.insuranceCode || '');
                                    setAccAddress(a.address || '');
                                    setAccSpecialtyId(a.specialtyId || '');
                                  }}
                                  className="text-teal-700 hover:bg-teal-50 p-2 rounded-lg cursor-pointer"
                                  title="Sửa thông tin & phân quyền"
                                >
                                  <Edit3 size={14} />
                                </button>
                                {a.username !== 'admin' && (
                                  <button
                                    id={`delete-acc-${a.id}`}
                                    type="button"
                                    onClick={() => {
                                      showCustomConfirm(
                                        'Xác nhận xóa tài khoản',
                                        `Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản "${a.fullName}" (${a.username}) khỏi hệ thống?`,
                                        async () => {
                                          await deleteUserAccount(a.id);
                                          if (editingAcc?.id === a.id) {
                                            setEditingAcc(null);
                                            clearAccountForm();
                                          }
                                          showCustomAlert(
                                            `Đã xóa tài khoản ${a.fullName} thành công.`,
                                            'success'
                                          );
                                        }
                                      );
                                    }}
                                    className="text-rose-600 hover:bg-rose-50 p-2 rounded-lg cursor-pointer"
                                    title="Xóa tài khoản"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Form edit Accounts */}
              <div className="xl:col-span-4 bg-white p-6 border border-slate-200 rounded-2xl shadow-sm">
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-4 border-b border-slate-100 pb-3 flex items-center gap-2">
                  <Settings size={17} className="text-teal-600" />
                  <span>{editingAcc ? 'Cập Nhật Tài Khoản' : 'Cấp Tài Khoản Mới'}</span>
                </h3>

                <form onSubmit={handleSaveAccount} className="space-y-3.5 text-xs">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      {accRole === 'Patient' ? 'Tên Đăng Nhập (SĐT Việt Nam 10 số hoặc Quốc tế +...) *' : 'Tên Đăng Nhập (Tài khoản hoặc Số ĐT) *'}
                    </label>
                    <input
                      id="acc-username-input"
                      type="text"
                      required
                      maxLength={accRole === 'Patient' ? 16 : undefined}
                      placeholder={accRole === 'Patient' ? 'VD: 0912345678 hoặc +821012345678' : 'VD: letan105'}
                      value={accUsername}
                      disabled={!!editingAcc}
                      onChange={(e) => {
                        const val = accRole === 'Patient' ? sanitizeFlexiblePhoneInput(e.target.value) : e.target.value;
                        setAccUsername(val);
                        if (accRole === 'Patient') setAccPhone(val);
                      }}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-slate-50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Họ và Tên thành viên *</label>
                    <input
                      id="acc-fullname-input"
                      type="text"
                      required
                      placeholder="VD: Nguyễn Thị Lan"
                      value={accFullName}
                      onChange={(e) => setAccFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      Số điện thoại {accRole === 'Patient' ? '*' : '(nếu có)'}
                    </label>
                    <input
                      id="acc-phone-input"
                      type="tel"
                      maxLength={16}
                      required={accRole === 'Patient'}
                      placeholder="VD: 0912345678 hoặc +821012345678"
                      value={accPhone}
                      onChange={(e) => {
                        const val = sanitizeFlexiblePhoneInput(e.target.value);
                        setAccPhone(val);
                        if (accRole === 'Patient' && editingAcc) {
                          setAccUsername(val);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <p className="text-[10px] text-slate-400">Việt Nam: đúng 10 số · Nước ngoài: +đầu số quốc gia</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700 block">Ngày sinh</label>
                      <input
                        type="date"
                        value={accDob}
                        onChange={(e) => setAccDob(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700 block">Giới tính</label>
                      <select
                        value={accGender}
                        onChange={(e) => setAccGender(e.target.value as any)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                        <option value="Khác">Khác</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700 block">CCCD / Hộ chiếu</label>
                      <input
                        type="text"
                        maxLength={15}
                        placeholder="12 số / Hộ chiếu"
                        value={accCccd}
                        onChange={(e) => setAccCccd(sanitizeFlexibleIdentityInput(e.target.value))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700 block">Mã thẻ BHYT</label>
                      <input
                        type="text"
                        maxLength={15}
                        placeholder="GD4797912345678"
                        value={accInsurance}
                        onChange={(e) => setAccInsurance(sanitizeBhytInput(e.target.value))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      <p className="text-[10px] text-slate-400">{BHYT_HINT}</p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Email</label>
                    <input
                      type="email"
                      placeholder="VD: benhnhan@gmail.com"
                      value={accEmail}
                      onChange={(e) => setAccEmail(e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Địa chỉ</label>
                    <input
                      type="text"
                      placeholder="VD: Thủy Sơn, Thủy Nguyên, Hải Phòng"
                      value={accAddress}
                      onChange={(e) => setAccAddress(e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Mật khẩu tài khoản *</label>
                    <input
                      id="acc-password-input"
                      type="text"
                      required
                      placeholder="VD: Abcd@1234"
                      value={accPassword}
                      onChange={(e) => setAccPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <p className="text-[10px] text-slate-400">{PASSWORD_HINT}</p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Vai trò Phân Quyền *</label>
                    <select
                      id="acc-role-select"
                      value={accRole}
                      onChange={(e) => {
                        const nextRole = e.target.value as any;
                        setAccRole(nextRole);
                        if (nextRole === 'Patient' && !editingAcc) {
                          const clean = sanitizeFlexiblePhoneInput(accUsername);
                          setAccUsername(clean);
                          if (!accPhone) setAccPhone(clean);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="Doctor">Bác Sĩ Chuyên Môn</option>
                      <option value="Receptionist">Lễ Tân Tiếp Đón</option>
                      <option value="Admin">Hệ Thống Admin</option>
                      <option value="Patient">Bệnh Nhân</option>
                    </select>
                  </div>

                  {(accRole === 'Doctor' || accRole === 'Receptionist') && (
                    <div className="space-y-1.5 animate-fadeIn">
                      <label className="font-bold text-teal-700 block">Khoa Lâm Sàng liên kết *</label>
                      <select
                        required
                        value={accSpecialtyId}
                        onChange={(e) => setAccSpecialtyId(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-teal-200 bg-teal-50/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        <option value="">-- Chọn Khoa phòng --</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-slate-500">
                        Liên kết tài khoản này tới phân hệ điều phối bệnh nhân tại khoa tương ứng.
                      </p>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <button
                      id="acc-save-btn"
                      type="submit"
                      className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer flex justify-center items-center gap-1.5"
                    >
                      <Plus size={15} />
                      <span>{editingAcc ? 'Lưu cập nhật' : 'Cấp tài khoản'}</span>
                    </button>
                    {editingAcc && (
                      <button
                        onClick={() => {
                          setEditingAcc(null);
                          clearAccountForm();
                        }}
                        type="button"
                        className="px-4 py-3 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-xl cursor-pointer"
                      >
                        Hủy
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* 7. NEWS ARTICLES CRUD PANEL */}
          {activeAdminTab === 'news' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 animate-fadeIn text-xs">
              <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Danh sách Bài viết &amp; Tin tức ({newsArticles.length})
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Đăng thông báo BHYT, chia sẻ y học thường thức hoặc tin hoạt động bệnh viện.
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    placeholder="Tìm bài viết theo tiêu đề hoặc nội dung..."
                    value={newsSearchTerm}
                    onChange={(e) => setNewsSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div className="space-y-3 max-h-[620px] overflow-y-auto pr-1">
                  {(() => {
                    const filteredNews = (newsArticles || []).filter(
                      (n) =>
                        n.title.toLowerCase().includes(newsSearchTerm.toLowerCase()) ||
                        n.content.toLowerCase().includes(newsSearchTerm.toLowerCase()) ||
                        (n.summary && n.summary.toLowerCase().includes(newsSearchTerm.toLowerCase()))
                    );

                    if (filteredNews.length === 0) {
                      return (
                        <div className="p-8 text-center text-slate-400 font-medium">
                          Không tìm thấy bài viết nào khớp với từ khóa tìm kiếm.
                        </div>
                      );
                    }

                    return filteredNews.map((news) => (
                      <div
                        key={news.id}
                        className="p-4 border border-slate-200 rounded-2xl flex gap-4 hover:bg-slate-50/70 transition-all"
                      >
                        <img
                          src={news.imageUrl}
                          alt={news.title}
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 rounded-xl object-cover shrink-0 bg-slate-100"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                                news.category === 'tin-tuc'
                                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                  : news.category === 'kien-thuc'
                                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {news.category === 'tin-tuc' && 'Hoạt động'}
                              {news.category === 'kien-thuc' && 'Y học thường thức'}
                              {news.category === 'thong-bao' && 'Thông báo BHYT'}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {news.publishDate || 'Hôm nay'}
                            </span>
                          </div>
                          <h4 className="font-bold text-slate-900 text-sm truncate">{news.title}</h4>
                          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                            {news.summary}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Eye size={12} className="text-slate-400" />
                              {(news.views || 0).toLocaleString('vi-VN')}
                            </span>
                            <span className="inline-flex items-center gap-1 text-rose-600">
                              <Heart size={12} />
                              {(news.likes || 0).toLocaleString('vi-VN')}
                            </span>
                            <span className="inline-flex items-center gap-1 text-teal-700">
                              <Share2 size={12} />
                              {(news.shares || 0).toLocaleString('vi-VN')}
                            </span>
                            {(news.galleryImages?.length || 0) > 0 && (
                              <span className="inline-flex items-center gap-1 text-indigo-700 font-sans font-semibold">
                                <Images size={12} />
                                {news.galleryImages?.length} ảnh trong bài
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5 justify-center shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNews(news);
                              setNewsTitle(news.title);
                              setNewsCategory(news.category);
                              setNewsAuthor(news.author || '');
                              setNewsSummary(news.summary || '');
                              setNewsContent(news.content);
                              setNewsImageUrl(news.imageUrl || '');
                              setNewsGalleryImages(news.galleryImages || []);
                            }}
                            className="px-3 py-1.5 text-xs font-bold border border-teal-200 text-teal-700 hover:bg-teal-50 rounded-lg cursor-pointer flex items-center gap-1.5 transition-all"
                          >
                            <Edit3 size={12} />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              showCustomConfirm(
                                'Xác nhận xóa bài viết',
                                `Bạn có chắc chắn muốn xóa vĩnh viễn bài viết "${news.title}"?`,
                                async () => {
                                  await deleteNewsArticle(news.id);
                                  showCustomAlert('Đã xóa bài viết thành công.', 'success');
                                }
                              );
                            }}
                            className="px-3 py-1.5 text-xs font-bold border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer flex items-center gap-1.5 transition-all"
                          >
                            <Trash2 size={12} />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>

              {/* Editor */}
              <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-2">
                  <Newspaper size={17} className="text-teal-600" />
                  <span>{editingNews ? 'Hiệu chỉnh bài viết' : 'Đăng bài viết mới'}</span>
                </h3>

                <form onSubmit={handleSaveNews} className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Tiêu đề bài tin *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Khai trương khu khám bệnh chất lượng cao mới..."
                      value={newsTitle}
                      onChange={(e) => setNewsTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Phân loại danh mục *</label>
                    <select
                      value={newsCategory}
                      onChange={(e) => setNewsCategory(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="tin-tuc">Tin Tức Hoạt Động</option>
                      <option value="kien-thuc">Y Học Thường Thức</option>
                      <option value="thong-bao">Thông Báo &amp; BHYT</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      Tác giả / Đơn vị biên soạn
                    </label>
                    <input
                      type="text"
                      placeholder="VD: BSCKI. Phạm Văn Duy - Khoa Nội Tổng Hợp"
                      value={newsAuthor}
                      onChange={(e) => setNewsAuthor(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      Tóm tắt ngắn (Để trống sẽ tự động trích)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Mô tả ngắn hiển thị ở trang danh mục..."
                      value={newsSummary}
                      onChange={(e) => setNewsSummary(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Nội dung chi tiết bài viết *</label>
                    <textarea
                      ref={newsContentRef}
                      rows={6}
                      required
                      placeholder="Nhập nội dung đầy đủ của bài viết... Có thể chèn [IMG:1], [IMG:2] để đặt ảnh đúng vị trí trong bài."
                      value={newsContent}
                      onChange={(e) => setNewsContent(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed"
                    />
                  </div>

                  <ImageUploadField
                    label="Ảnh bìa đại diện bài viết"
                    value={newsImageUrl}
                    onChange={setNewsImageUrl}
                    previewAspect="video"
                    maxDimension={1000}
                    maxBytes={130 * 1024}
                    placeholder="https://images.unsplash.com/..."
                    quickPresets={[
                      {
                        url: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=900',
                        label: 'Bệnh viện',
                      },
                      {
                        url: 'https://images.unsplash.com/photo-1584515901407-4b65e90a6761?auto=format&fit=crop&q=80&w=900',
                        label: 'Y tế',
                      },
                      {
                        url: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=900',
                        label: 'Bác sĩ',
                      },
                    ]}
                  />

                  <ArticleImagesField
                    images={newsGalleryImages}
                    onChange={setNewsGalleryImages}
                    onInsertMarker={handleInsertNewsImageMarker}
                    onNotify={showCustomAlert}
                  />

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer flex justify-center items-center gap-1.5"
                    >
                      <Plus size={15} />
                      <span>{editingNews ? 'Cập nhật bài viết' : 'Xác nhận phát hành'}</span>
                    </button>
                    {(editingNews || newsTitle) && (
                      <button
                        onClick={() => clearNewsForm()}
                        type="button"
                        className="px-4 py-3 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-xl cursor-pointer"
                      >
                        Hủy
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* 8. CONTACTS SETTINGS PANEL */}
          {activeAdminTab === 'contact' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm max-w-3xl space-y-6 animate-fadeIn text-xs">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Phone size={18} className="text-teal-600" />
                  <span>Cấu Hình Thông Tin Liên Hệ &amp; Hotline Bệnh Viện</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Thay đổi số điện thoại hotline, đường dây nóng cấp cứu và email chính thức. Thông tin sau khi lưu sẽ đồng bộ tức thì lên Header, Footer và nút Liên hệ nhanh.
                </p>
              </div>

              <form onSubmit={handleSaveHospitalContact} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      Tổng đài Chăm sóc khách hàng (Hotline) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="VD: 1900 9095"
                      value={phoneHotline}
                      onChange={(e) => setPhoneHotline(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono font-bold text-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      Hotline Đường dây nóng Cấp cứu (24/7) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="VD: 0225 3859 135"
                      value={phoneEmergency}
                      onChange={(e) => setPhoneEmergency(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono font-bold text-rose-600 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Hộp thư điện tử bệnh viện (Email hỗ trợ) *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="VD: bvdkthuynguyen@gmail.com"
                    value={emailSupport}
                    onChange={(e) => setEmailSupport(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">Địa chỉ trụ sở chính bệnh viện *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="VD: Thôn Bạch Đằng, Xã Thủy Sơn, Huyện Thủy Nguyên, Thành phố Hải Phòng"
                    value={addressClinic}
                    onChange={(e) => setAddressClinic(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed text-slate-800 text-sm"
                  />
                </div>

                <div className="p-4 bg-teal-50 border border-teal-100 rounded-xl text-xs text-teal-900 leading-relaxed">
                  <strong>Lưu ý đồng bộ:</strong> Thông tin liên hệ sau khi lưu sẽ được cập nhật trực tiếp lên hệ thống dữ liệu và hiển thị ngay trên toàn website.
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm rounded-xl shadow-sm cursor-pointer flex justify-center items-center gap-2 transition-colors"
                >
                  <CheckCircle2 size={16} />
                  <span>Cập Nhật Thông Tin Ngay</span>
                </button>
              </form>
            </div>
          )}

          {/* 10B. PATIENT SEARCH PANEL */}
          {activeAdminTab === 'patients' && (
            <div className="animate-fadeIn">
              <PatientSearchPanel
                title="Tìm Kiếm & Tra Cứu Bệnh Nhân Toàn Viện"
                subtitle="Tra cứu toàn bộ bệnh nhân có tài khoản và khách tiếp đón tại quầy theo họ tên, SĐT, CCCD, BHYT, giới tính, chuyên khoa và xem lịch sử đăng ký khám."
                onPrintSlip={(b) => setPrintingAdminTicket(b)}
              />
            </div>
          )}

          {/* 11. DEPARTMENTS MANAGEMENT PANEL */}
          {activeAdminTab === 'departments' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 animate-fadeIn text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                    <Building2 size={18} className="text-teal-600" />
                    <span>Quản Lý Chuyên Khoa &amp; Phòng Khám ({departments.length})</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Cấu hình chuyên khoa lâm sàng và danh sách phòng khám trực thuộc từng khoa để chọn nhanh khi phân công bác sĩ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNewDeptId('');
                    setNewDeptName('');
                    setNewDeptDescription('');
                    setNewDeptIcon('Stethoscope');
                    setNewDeptHighlights('');
                    setNewDeptImageUrl('');
                    setNewDeptRooms([]);
                    setNewDeptRoomInput('');
                    setShowAddDeptModal(true);
                  }}
                  className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl cursor-pointer flex items-center justify-center gap-1.5 self-start sm:self-center transition-colors shadow-sm"
                >
                  <Plus size={15} />
                  <span>Thêm Chuyên khoa mới</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {departments.map((dept) => {
                  const deptRooms = getDepartmentRooms(dept.id);
                  return (
                    <div
                      key={dept.id}
                      className="border border-slate-200 rounded-2xl p-5 bg-white hover:border-teal-300 hover:shadow-sm transition-all flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl shrink-0">
                            <Building2 size={18} />
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-extrabold text-sm text-slate-900 leading-snug">
                              {dept.name}
                            </h4>
                            <span className="font-mono text-[11px] text-slate-400">{dept.id}</span>
                          </div>
                        </div>

                        <p className="text-slate-600 text-xs leading-relaxed line-clamp-2">
                          {dept.description}
                        </p>

                        {/* Clinic Rooms Preview per Department */}
                        <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                              <DoorOpen size={13} className="text-teal-600" />
                              <span>Phòng khám ({deptRooms.length})</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setManagingRoomsDept(dept);
                                setRoomDraftInput('');
                                setRenamingRoomOld(null);
                              }}
                              className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                            >
                              + Thêm / Sửa
                            </button>
                          </div>

                          {deptRooms.length === 0 ? (
                            <p className="text-[11px] text-slate-400 italic">
                              Chưa cấu hình phòng khám riêng cho khoa này.
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {deptRooms.slice(0, 4).map((rm) => (
                                <span
                                  key={rm}
                                  className="px-2 py-0.5 bg-white border border-slate-200 rounded-md text-[11px] font-medium text-slate-700"
                                >
                                  {rm}
                                </span>
                              ))}
                              {deptRooms.length > 4 && (
                                <span className="px-2 py-0.5 bg-teal-50 border border-teal-200 rounded-md text-[11px] font-bold text-teal-700">
                                  +{deptRooms.length - 4} phòng
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex justify-between items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setManagingRoomsDept(dept);
                            setRoomDraftInput('');
                            setRenamingRoomOld(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer transition-colors"
                        >
                          <DoorOpen size={13} className="text-teal-700" />
                          <span>Phòng khám</span>
                        </button>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDept(dept);
                              setEditedDeptName(dept.name);
                              setEditedDeptDescription(dept.description || '');
                              setEditedDeptIcon(dept.icon || 'Stethoscope');
                              setEditedDeptHighlights(dept.highlights?.join(', ') || '');
                              setEditedDeptImageUrl(dept.imageUrl || '');
                              setEditedDeptRooms(getDepartmentRooms(dept.id));
                              setEditDeptRoomInput('');
                            }}
                            className="px-3 py-1.5 text-xs bg-teal-50 border border-teal-200 hover:bg-teal-100 text-teal-800 font-bold rounded-lg cursor-pointer transition-colors"
                          >
                            Sửa khoa
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              showCustomConfirm(
                                'Xác nhận xóa chuyên khoa',
                                `Bạn có chắc muốn xóa chuyên khoa "${dept.name}" này?`,
                                async () => {
                                  await deleteDepartment(dept.id);
                                  showCustomAlert(
                                    `Đã xóa chuyên khoa ${dept.name} thành công.`,
                                    'success'
                                  );
                                }
                              );
                            }}
                            className="px-3 py-1.5 text-xs bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-bold rounded-lg cursor-pointer transition-colors"
                          >
                            Xóa
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Edit Department Modal */}
              {editingDept && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                  <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-2xl p-6 text-left space-y-4 text-xs shadow-xl max-h-[90vh] overflow-y-auto">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <h4 className="font-extrabold text-base text-slate-900">
                        Cập Nhật Chuyên Khoa Lâm Sàng
                      </h4>
                      <button
                        type="button"
                        onClick={() => setEditingDept(null)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center gap-2">
                      <div>
                        <p className="text-slate-400 text-[11px] uppercase font-bold">
                          Mã định danh khoa
                        </p>
                        <strong className="text-teal-700 font-mono text-xs">{editingDept.id}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAutoSuggestIntro(editedDeptName, true)}
                        className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl font-bold cursor-pointer transition-all shrink-0"
                      >
                        Gợi ý mô tả mẫu
                      </button>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!editedDeptName.trim()) return;
                        showCustomConfirm(
                          'Xác nhận sửa chuyên khoa',
                          `Bạn có chắc chắn muốn lưu thay đổi cho chuyên khoa "${editedDeptName.trim()}" không?`,
                          async () => {
                            await updateDepartment({
                              ...editingDept,
                              name: editedDeptName.trim(),
                              description: editedDeptDescription.trim(),
                              icon: editedDeptIcon,
                              imageUrl: editedDeptImageUrl.trim() || editingDept.imageUrl,
                              highlights: editedDeptHighlights
                                ? editedDeptHighlights
                                    .split(',')
                                    .map((item) => item.trim())
                                    .filter(Boolean)
                                : [],
                              rooms: editedDeptRooms,
                            });
                            setEditingDept(null);
                            showCustomAlert('Cập nhật chuyên khoa & phòng khám thành công!', 'success');
                          },
                          'primary'
                        );
                      }}
                      className="space-y-4"
                    >
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 block">Tên chuyên khoa *</label>
                        <input
                          type="text"
                          required
                          value={editedDeptName}
                          onChange={(e) => setEditedDeptName(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 block">
                          Lời Giới Thiệu Chuyên Khoa
                        </label>
                        <textarea
                          rows={3}
                          placeholder="Nhập phần giới thiệu khoa chi tiết..."
                          value={editedDeptDescription}
                          onChange={(e) => setEditedDeptDescription(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                        />
                      </div>

                      {/* Rooms tag editor inside Edit Department modal */}
                      <div className="space-y-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <label className="font-bold text-slate-700 flex items-center gap-1.5">
                          <DoorOpen size={14} className="text-teal-600" />
                          <span>Danh sách phòng khám của khoa ({editedDeptRooms.length})</span>
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="VD: Phòng khám 204 – Tầng 2 nhà G"
                            value={editDeptRoomInput}
                            onChange={(e) => setEditDeptRoomInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const trimmed = editDeptRoomInput.trim();
                                if (!trimmed) return;
                                if (editedDeptRooms.includes(trimmed)) {
                                  showCustomAlert('Phòng khám này đã tồn tại trong khoa.', 'info');
                                  return;
                                }
                                showCustomConfirm(
                                  'Xác nhận thêm phòng khám',
                                  `Bạn có muốn thêm "${trimmed}" vào danh sách phòng khám của khoa không?`,
                                  () => {
                                    setEditedDeptRooms((prev) => [...prev, trimmed]);
                                    setEditDeptRoomInput('');
                                  },
                                  'primary'
                                );
                              }
                            }}
                            className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const trimmed = editDeptRoomInput.trim();
                              if (!trimmed) return;
                              if (editedDeptRooms.includes(trimmed)) {
                                showCustomAlert('Phòng khám này đã tồn tại trong khoa.', 'info');
                                return;
                              }
                              showCustomConfirm(
                                'Xác nhận thêm phòng khám',
                                `Bạn có muốn thêm "${trimmed}" vào danh sách phòng khám của khoa không?`,
                                () => {
                                  setEditedDeptRooms((prev) => [...prev, trimmed]);
                                  setEditDeptRoomInput('');
                                },
                                'primary'
                              );
                            }}
                            className="px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl cursor-pointer shrink-0"
                          >
                            + Thêm
                          </button>
                        </div>
                        {editedDeptRooms.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {editedDeptRooms.map((rm) => (
                              <span
                                key={rm}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700"
                              >
                                <span>{rm}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    showCustomConfirm(
                                      'Xác nhận xóa phòng khám',
                                      `Bạn có muốn bỏ phòng "${rm}" khỏi danh sách phòng khám của khoa không?`,
                                      () =>
                                        setEditedDeptRooms((prev) =>
                                          prev.filter((item) => item !== rm)
                                        ),
                                      'danger'
                                    )
                                  }
                                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                  title="Xóa phòng"
                                >
                                  <X size={12} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">Biểu tượng (Icon) *</label>
                          <select
                            value={editedDeptIcon}
                            onChange={(e) => setEditedDeptIcon(e.target.value)}
                            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-semibold"
                          >
                            <option value="Stethoscope">Stethoscope (Khám bệnh)</option>
                            <option value="Activity">Activity (Cấp cứu)</option>
                            <option value="Heart">Heart (Tim mạch)</option>
                            <option value="Scissors">Scissors (Ngoại t.hợp)</option>
                            <option value="Baby">Baby (Nhi khoa)</option>
                            <option value="Smile">Smile (Răng Hàm Mặt)</option>
                            <option value="Scan">Scan (CĐ Hình ảnh)</option>
                            <option value="Sparkles">Sparkles (Sản phụ khoa)</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Thế mạnh (phân tách bằng dấu phẩy)
                          </label>
                          <input
                            type="text"
                            placeholder="Cấp cứu 24/7, Gây mê không đau..."
                            value={editedDeptHighlights}
                            onChange={(e) => setEditedDeptHighlights(e.target.value)}
                            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                        </div>
                      </div>

                      <ImageUploadField
                        label="Hình ảnh đại diện chuyên khoa"
                        value={editedDeptImageUrl}
                        onChange={setEditedDeptImageUrl}
                        previewAspect="video"
                        maxDimension={1000}
                        maxBytes={130 * 1024}
                        placeholder="https://images.unsplash.com/..."
                      />

                      <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                        <button
                          type="submit"
                          className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl cursor-pointer"
                        >
                          Lưu thay đổi
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingDept(null)}
                          className="px-4 py-2.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 font-semibold"
                        >
                          Hủy bỏ
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Add Department Modal */}
              {showAddDeptModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                  <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-2xl p-6 text-left space-y-4 text-xs shadow-xl max-h-[90vh] overflow-y-auto">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <h4 className="font-extrabold text-base text-slate-900">
                        Thêm Chuyên Khoa Lâm Sàng Mới
                      </h4>
                      <button
                        type="button"
                        onClick={() => setShowAddDeptModal(false)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newDeptName.trim())
                          return showCustomAlert('Chưa điền tên khoa!', 'error');
                        const highlightsArr = newDeptHighlights
                          ? newDeptHighlights
                              .split(',')
                              .map((item) => item.trim())
                              .filter(Boolean)
                          : [];
                        showCustomConfirm(
                          'Xác nhận thêm chuyên khoa mới',
                          `Bạn có chắc chắn muốn tạo mới chuyên khoa "${newDeptName.trim()}" không?`,
                          async () => {
                            try {
                              await addDepartment({
                                id: newDeptId.trim() || undefined,
                                name: newDeptName.trim(),
                                description: newDeptDescription.trim(),
                                icon: newDeptIcon,
                                imageUrl: newDeptImageUrl.trim() || undefined,
                                highlights: highlightsArr,
                                rooms: newDeptRooms,
                              });
                              setShowAddDeptModal(false);
                              showCustomAlert('Đã thêm chuyên khoa & phòng khám mới thành công!', 'success');
                            } catch (err: any) {
                              showCustomAlert(err?.message || 'Không thể thêm chuyên khoa mới.', 'error');
                            }
                          },
                          'primary'
                        );
                      }}
                      className="space-y-4"
                    >
                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 block">Tên chuyên khoa *</label>
                        <input
                          type="text"
                          required
                          placeholder="VD: Khoa Hồi Sức Tích Cực"
                          value={newDeptName}
                          onChange={(e) => setNewDeptName(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-bold text-slate-700 block">
                          Mã khoa / Slug (Không bắt buộc)
                        </label>
                        <input
                          type="text"
                          placeholder="Tự sinh nếu trống, VD: hoi-suc-tich-cuc"
                          value={newDeptId}
                          onChange={(e) => setNewDeptId(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <label className="font-bold text-slate-700">Mô tả giới thiệu khoa</label>
                          <button
                            type="button"
                            onClick={() => handleAutoSuggestIntro(newDeptName, false)}
                            className="text-[11px] text-teal-800 font-bold bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200 hover:bg-teal-100 cursor-pointer"
                          >
                            Gợi ý mô tả mẫu
                          </button>
                        </div>
                        <textarea
                          rows={3}
                          placeholder="Nhập nội dung giới thiệu khoa..."
                          value={newDeptDescription}
                          onChange={(e) => setNewDeptDescription(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>

                      {/* Rooms tag editor inside Add Department modal */}
                      <div className="space-y-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <label className="font-bold text-slate-700 flex items-center gap-1.5">
                          <DoorOpen size={14} className="text-teal-600" />
                          <span>Phòng khám thuộc khoa ({newDeptRooms.length})</span>
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="VD: Phòng khám 101 – Tầng 1"
                            value={newDeptRoomInput}
                            onChange={(e) => setNewDeptRoomInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const trimmed = newDeptRoomInput.trim();
                                if (!trimmed) return;
                                if (newDeptRooms.includes(trimmed)) {
                                  showCustomAlert('Phòng khám này đã có trong danh sách.', 'info');
                                  return;
                                }
                                showCustomConfirm(
                                  'Xác nhận thêm phòng khám',
                                  `Bạn có muốn thêm "${trimmed}" vào danh sách phòng khám của khoa mới không?`,
                                  () => {
                                    setNewDeptRooms((prev) => [...prev, trimmed]);
                                    setNewDeptRoomInput('');
                                  },
                                  'primary'
                                );
                              }
                            }}
                            className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const trimmed = newDeptRoomInput.trim();
                              if (!trimmed) return;
                              if (newDeptRooms.includes(trimmed)) {
                                showCustomAlert('Phòng khám này đã có trong danh sách.', 'info');
                                return;
                              }
                              showCustomConfirm(
                                'Xác nhận thêm phòng khám',
                                `Bạn có muốn thêm "${trimmed}" vào danh sách phòng khám của khoa mới không?`,
                                () => {
                                  setNewDeptRooms((prev) => [...prev, trimmed]);
                                  setNewDeptRoomInput('');
                                },
                                'primary'
                              );
                            }}
                            className="px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl cursor-pointer shrink-0"
                          >
                            + Thêm
                          </button>
                        </div>
                        {newDeptRooms.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {newDeptRooms.map((rm) => (
                              <span
                                key={rm}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700"
                              >
                                <span>{rm}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    showCustomConfirm(
                                      'Xác nhận xóa phòng khám',
                                      `Bạn có muốn bỏ phòng "${rm}" khỏi danh sách phòng khám không?`,
                                      () =>
                                        setNewDeptRooms((prev) =>
                                          prev.filter((item) => item !== rm)
                                        ),
                                      'danger'
                                    )
                                  }
                                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <X size={12} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">Biểu tượng (Icon) *</label>
                          <select
                            value={newDeptIcon}
                            onChange={(e) => setNewDeptIcon(e.target.value)}
                            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-semibold"
                          >
                            <option value="Stethoscope">Stethoscope (Khám bệnh)</option>
                            <option value="Activity">Activity (Cấp cứu)</option>
                            <option value="Heart">Heart (Tim mạch)</option>
                            <option value="Scissors">Scissors (Ngoại t.hợp)</option>
                            <option value="Baby">Baby (Nhi khoa)</option>
                            <option value="Smile">Smile (Răng Hàm Mặt)</option>
                            <option value="Scan">Scan (CĐ Hình ảnh)</option>
                            <option value="Sparkles">Sparkles (Sản phụ khoa)</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="font-bold text-slate-700 block">
                            Thế mạnh (Dấu phẩy)
                          </label>
                          <input
                            type="text"
                            placeholder="VD: Cấp cứu 24/7, Đặt nội khí quản"
                            value={newDeptHighlights}
                            onChange={(e) => setNewDeptHighlights(e.target.value)}
                            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                        </div>
                      </div>

                      <ImageUploadField
                        label="Hình ảnh đại diện chuyên khoa"
                        value={newDeptImageUrl}
                        onChange={setNewDeptImageUrl}
                        previewAspect="video"
                        maxDimension={1000}
                        maxBytes={130 * 1024}
                        placeholder="https://images.unsplash.com/..."
                      />

                      <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                        <button
                          type="submit"
                          className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl cursor-pointer"
                        >
                          Tạo chuyên khoa
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddDeptModal(false)}
                          className="px-4 py-2.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 font-semibold"
                        >
                          Hủy bỏ
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* DEDICATED CLINIC ROOMS MANAGER MODAL (Accessible from Departments & Doctors tabs) */}
      {managingRoomsDept && (() => {
        const liveDept = departments.find((d) => d.id === managingRoomsDept.id) || managingRoomsDept;
        const currentRooms = getDepartmentRooms(liveDept.id);

        const saveRoomsForDept = async (nextRooms: string[]) => {
          const updated: Department = { ...liveDept, rooms: nextRooms };
          await updateDepartment(updated);
          setManagingRoomsDept(updated);
        };

        const handleAddRoom = () => {
          const trimmed = roomDraftInput.trim();
          if (!trimmed) {
            showCustomAlert('Vui lòng nhập tên phòng khám!', 'error');
            return;
          }
          if (currentRooms.includes(trimmed)) {
            showCustomAlert(`Phòng "${trimmed}" đã tồn tại trong khoa.`, 'info');
            return;
          }
          showCustomConfirm(
            'Xác nhận thêm phòng khám',
            `Bạn có chắc chắn muốn thêm phòng "${trimmed}" vào ${liveDept.name} không?`,
            async () => {
              await saveRoomsForDept([...currentRooms, trimmed]);
              setRoomDraftInput('');
              showCustomAlert(`Đã thêm phòng "${trimmed}" vào ${liveDept.name}.`, 'success');
            },
            'primary'
          );
        };

        return (
          <div className="fixed inset-0 z-[998] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-2xl p-6 text-left space-y-4 text-xs shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                    <DoorOpen size={18} className="text-teal-600" />
                    <span>Quản Lý Phòng Khám Theo Khoa</span>
                  </h4>
                  <p className="text-xs text-teal-700 font-bold mt-0.5">{liveDept.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setManagingRoomsDept(null);
                    setRenamingRoomOld(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Add new room bar */}
              <div className="space-y-2">
                <label className="font-bold text-slate-700 block">Thêm phòng khám mới vào khoa</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="VD: Phòng khám 204 – Tầng 2 nhà G"
                    value={roomDraftInput}
                    onChange={(e) => setRoomDraftInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddRoom();
                      }
                    }}
                    className="flex-1 min-w-0 px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddRoom}
                    className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl cursor-pointer shrink-0 flex items-center gap-1"
                  >
                    <Plus size={14} />
                    <span>Thêm phòng</span>
                  </button>
                </div>
              </div>

              {/* Existing rooms list */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">
                    Danh sách phòng hiện có ({currentRooms.length})
                  </span>
                  {currentRooms.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const prefix = liveDept.name.replace(/^Khoa\s+/i, '');
                        showCustomConfirm(
                          'Xác nhận thêm 3 phòng khám mẫu',
                          `Bạn có chắc chắn muốn khởi tạo nhanh 3 phòng khám mẫu cho ${liveDept.name} không?`,
                          async () => {
                            await saveRoomsForDept([
                              `Phòng khám 1 – ${prefix}`,
                              `Phòng khám 2 – ${prefix}`,
                              `Phòng khám 3 – ${prefix}`,
                            ]);
                            showCustomAlert('Đã tạo nhanh 3 phòng khám mẫu cho khoa!', 'success');
                          },
                          'primary'
                        );
                      }}
                      className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                    >
                      + Tạo nhanh 3 phòng mẫu
                    </button>
                  )}
                </div>

                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-64 overflow-y-auto custom-scrollbar-panel bg-slate-50/50">
                  {currentRooms.length === 0 ? (
                    <p className="p-6 text-center text-slate-400 italic">
                      Chưa có phòng khám nào trong khoa này. Hãy nhập tên phòng ở trên để thêm mới.
                    </p>
                  ) : (
                    currentRooms.map((roomName) => {
                      const assignedDoctorsCount = doctors.filter(
                        (doc) => doc.specialtyId === liveDept.id && doc.room === roomName
                      ).length;
                      const isRenaming = renamingRoomOld === roomName;

                      return (
                        <div
                          key={roomName}
                          className="p-3 bg-white flex items-center justify-between gap-2"
                        >
                          {isRenaming ? (
                            <div className="flex-1 flex items-center gap-2">
                              <input
                                type="text"
                                value={renamingRoomValue}
                                onChange={(e) => setRenamingRoomValue(e.target.value)}
                                className="flex-1 min-w-0 px-2.5 py-1.5 border border-teal-300 rounded-lg font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextName = renamingRoomValue.trim();
                                  if (!nextName) return;
                                  if (nextName !== roomName && currentRooms.includes(nextName)) {
                                    showCustomAlert('Tên phòng này đã tồn tại trong khoa.', 'error');
                                    return;
                                  }
                                  showCustomConfirm(
                                    'Xác nhận sửa tên phòng khám',
                                    `Bạn có chắc chắn muốn đổi tên phòng "${roomName}" thành "${nextName}" không?`,
                                    async () => {
                                      const nextRooms = currentRooms.map((r) =>
                                        r === roomName ? nextName : r
                                      );
                                      await saveRoomsForDept(nextRooms);
                                      // Sync any doctors in this department assigned to the renamed room
                                      await Promise.all(
                                        doctors
                                          .filter((d) => d.specialtyId === liveDept.id && d.room === roomName)
                                          .map((d) => updateDoctor({ ...d, room: nextName }))
                                      );
                                      setRenamingRoomOld(null);
                                      showCustomAlert(`Đã đổi tên phòng thành "${nextName}".`, 'success');
                                    },
                                    'primary'
                                  );
                                }}
                                className="px-2.5 py-1.5 bg-teal-600 text-white font-bold rounded-lg cursor-pointer"
                              >
                                Lưu
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingRoomOld(null)}
                                className="px-2.5 py-1.5 border border-slate-200 rounded-lg cursor-pointer"
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="min-w-0">
                                <span className="font-bold text-slate-800 block truncate">
                                  {roomName}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  {assignedDoctorsCount} bác sĩ đang phụ trách
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenamingRoomOld(roomName);
                                    setRenamingRoomValue(roomName);
                                  }}
                                  className="p-1.5 text-teal-700 hover:bg-teal-50 rounded-lg cursor-pointer"
                                  title="Đổi tên phòng"
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    showCustomConfirm(
                                      'Xác nhận xóa phòng khám',
                                      `Bạn có chắc chắn muốn xóa phòng "${roomName}" khỏi ${liveDept.name} không?`,
                                      async () => {
                                        const nextRooms = currentRooms.filter((r) => r !== roomName);
                                        await saveRoomsForDept(nextRooms);
                                        showCustomAlert(`Đã xóa phòng "${roomName}" khỏi khoa.`, 'success');
                                      },
                                      'danger'
                                    );
                                  }}
                                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                  title="Xóa phòng khỏi khoa"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setManagingRoomsDept(null);
                    setRenamingRoomOld(null);
                  }}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl cursor-pointer"
                >
                  Hoàn tất
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal: Admin Print Examination Slip (Available across Billing, Records, Patients) */}
      {printingAdminTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl p-6 text-left space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-lg">
                Phiếu khám bệnh (Admin)
              </span>
              <button
                type="button"
                onClick={() => setPrintingAdminTicket(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="border border-slate-200 p-4 rounded-xl space-y-3 font-sans bg-slate-50/40">
              <div className="text-center space-y-0.5 border-b border-dashed border-slate-200 pb-2.5">
                <h4 className="text-[11px] font-bold uppercase text-slate-500">
                  Sở Y Tế Hải Phòng
                </h4>
                <h3 className="text-sm font-black uppercase text-teal-800">
                  BV ĐA KHOA THỦY NGUYÊN
                </h3>
                <span className="text-[10px] text-slate-400 block font-mono">
                  Mã phiếu: {printingAdminTicket.id}
                </span>
              </div>

              <div className="text-center py-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                  Số thứ tự lâm sàng
                </span>
                <strong className="text-2xl font-mono text-teal-700 block">
                  {printingAdminTicket.queueNumber || 'QT-01'}
                </strong>
                <span className="text-[11px] text-teal-700 font-extrabold uppercase block">
                  {printingAdminTicket.departmentName}
                </span>
              </div>

              <div className="space-y-1.5 text-slate-700 text-xs">
                <p>
                  <strong>Bệnh nhân:</strong> {printingAdminTicket.patientName}
                </p>
                <p>
                  <strong>SĐT:</strong> {printingAdminTicket.patientPhone} ·{' '}
                  {printingAdminTicket.gender} ({printingAdminTicket.dob})
                </p>
                <p>
                  <strong>Bác sĩ:</strong> {printingAdminTicket.doctorName}
                </p>
                <p>
                  <strong>Lịch khám:</strong> {printingAdminTicket.appointmentTime} ·{' '}
                  {printingAdminTicket.appointmentDate}
                </p>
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
                onClick={() => setPrintingAdminTicket(null)}
                className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN ACCOUNT FULL DETAILS MODAL */}
      {viewedAccountDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-4xl rounded-2xl p-6 text-left space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl text-xs">
            <div className="flex justify-between items-start gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-extrabold text-base text-slate-900">
                  Hồ Sơ Tài Khoản: {viewedAccountDetail.fullName}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">
                  ID: {viewedAccountDetail.id} · Tên đăng nhập: {viewedAccountDetail.username} · Vai trò: {viewedAccountDetail.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewedAccountDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Liên hệ</span>
                <p><strong>Số điện thoại:</strong> <span className="font-mono">{viewedAccountDetail.phone || 'Chưa cập nhật'}</span></p>
                <p><strong>Email:</strong> {viewedAccountDetail.email || 'Chưa cập nhật'}</p>
                <p><strong>Địa chỉ:</strong> {viewedAccountDetail.address || 'Chưa cập nhật'}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Hành chính &amp; Giấy tờ</span>
                <p><strong>Ngày sinh:</strong> <span className="font-mono">{viewedAccountDetail.dob || 'Chưa cập nhật'}</span></p>
                <p><strong>Giới tính:</strong> {viewedAccountDetail.gender || 'Chưa cập nhật'}</p>
                <p><strong>CCCD / Hộ chiếu:</strong> <span className="font-mono">{viewedAccountDetail.cccd || 'Chưa cập nhật'}</span></p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Bảo hiểm &amp; Trạng thái</span>
                <p><strong>Mã thẻ BHYT:</strong> <span className="font-mono font-bold text-teal-700">{viewedAccountDetail.insuranceCode || 'Chưa cập nhật'}</span></p>
                <p><strong>Trạng thái:</strong> {viewedAccountDetail.status === 'Active' ? 'Đang hoạt động' : 'Đã khóa'}</p>
                <p><strong>Mật khẩu:</strong> <span className="font-mono">{viewedAccountDetail.password || '—'}</span></p>
              </div>
            </div>

            {viewedAccountDetail.role === 'Patient' && (
              <div className="space-y-2">
                <h5 className="font-extrabold text-xs uppercase tracking-wider text-slate-700">
                  Lịch sử đặt lịch &amp; Khám bệnh của bệnh nhân
                </h5>
                {(() => {
                  const linkedBookings = bookings.filter((b) => {
                    if (b.patientAccountId && b.patientAccountId === viewedAccountDetail.id) return true;
                    const accPhone = (viewedAccountDetail.phone || viewedAccountDetail.username || '').trim().toLowerCase();
                    if (accPhone && b.patientPhone.trim().toLowerCase() === accPhone) return true;
                    const accCccd = (viewedAccountDetail.cccd || '').trim().toUpperCase();
                    if (accCccd && b.cccd && b.cccd.trim().toUpperCase() === accCccd) return true;
                    return false;
                  });
                  if (linkedBookings.length === 0) {
                    return (
                      <p className="py-6 text-center text-slate-400 italic border border-dashed border-slate-200 rounded-xl">
                        Chưa có phiếu đặt lịch khám nào liên kết với tài khoản này.
                      </p>
                    );
                  }
                  return (
                    <div className="border border-slate-200 rounded-xl overflow-y-auto max-h-[260px] custom-scrollbar-panel">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600 text-[10px] font-bold uppercase border-b border-slate-200 sticky top-0">
                          <tr>
                            <th className="py-2 px-3">Mã phiếu / Ngày</th>
                            <th className="py-2 px-3">Khoa / Bác sĩ</th>
                            <th className="py-2 px-3">Lý do đăng ký</th>
                            <th className="py-2 px-3">Trạng thái</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {linkedBookings.map((b) => (
                            <tr key={b.id}>
                              <td className="py-2 px-3 font-mono">
                                <strong className="text-teal-700 block">{b.id}</strong>
                                <span className="text-[10px] text-slate-500">{b.appointmentTime} · {b.appointmentDate}</span>
                              </td>
                              <td className="py-2 px-3">
                                <strong className="block text-slate-800">{b.departmentName}</strong>
                                <span className="text-[11px] text-slate-500">{b.doctorName}</span>
                              </td>
                              <td className="py-2 px-3 text-slate-600">
                                {b.reason || 'Đăng ký khám chuyên khoa'}
                              </td>
                              <td className="py-2 px-3 font-bold">{b.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const a = viewedAccountDetail;
                  setViewedAccountDetail(null);
                  setEditingAcc(a);
                  setAccUsername(a.username);
                  setAccPassword(a.password || '');
                  setAccFullName(a.fullName);
                  setAccRole(a.role);
                  setAccPhone(a.phone || '');
                  setAccEmail(a.email || '');
                  setAccDob(a.dob || '');
                  setAccGender(a.gender || 'Nam');
                  setAccCccd(a.cccd || '');
                  setAccInsurance(a.insuranceCode || '');
                  setAccAddress(a.address || '');
                  setAccSpecialtyId(a.specialtyId || '');
                }}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold text-xs cursor-pointer"
              >
                Chỉnh sửa tài khoản này
              </button>
              <button
                type="button"
                onClick={() => setViewedAccountDetail(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM CONFIRM DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(confirmState?.isOpen)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        tone={confirmState?.tone}
        isLoading={isConfirmLoading}
        onConfirm={handleRunConfirm}
        onCancel={() => {
          if (!isConfirmLoading) setConfirmState(null);
        }}
      />

      {/* CUSTOM TOAST ALERT */}
      {alertState?.isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="fixed top-6 right-6 z-[1000] flex items-center gap-2.5 p-4 py-3 bg-slate-900 text-white rounded-2xl shadow-xl text-xs max-w-sm border border-slate-800"
        >
          <div
            className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-[11px] shrink-0 font-bold ${
              alertState.type === 'error'
                ? 'bg-rose-500'
                : alertState.type === 'info'
                ? 'bg-sky-500'
                : 'bg-emerald-500'
            }`}
          >
            {alertState.type === 'error' ? '!' : alertState.type === 'info' ? 'i' : '✓'}
          </div>
          <p className="font-semibold text-white pr-2 leading-tight">{alertState.message}</p>
          <button
            type="button"
            onClick={() => setAlertState(null)}
            className="text-slate-400 hover:text-white ml-auto cursor-pointer"
          >
            <X size={14} />
          </button>
        </motion.div>
      )}
    </div>
  );
}
