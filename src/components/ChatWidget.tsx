/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageSquare,
  X,
  Send,
  RotateCcw,
  HeartPulse,
  Phone,
  CalendarCheck,
  Search,
  Building2,
  Clock,
  ArrowRight,
  Stethoscope,
  AlertTriangle,
  Loader2,
  Activity,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ChatAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
}

type UrgencyLevel = 'emergency' | 'soon' | 'routine';
type ChatIntent =
  | 'symptom'
  | 'emergency'
  | 'schedule'
  | 'doctor_dept'
  | 'booking_lookup'
  | 'hospital_info';

interface ChatMessage {
  id: string;
  sender: 'user' | 'support';
  text: string;
  timestamp: string;
  intent?: ChatIntent;
  urgency?: UrgencyLevel;
  recommendedDeptName?: string;
  possibleConditions?: string[];
  details?: string[];
  followUpSuggestions?: string[];
  disclaimer?: string;
  isError?: boolean;
  actions?: ChatAction[];
}

interface DiagnosisApiResponse {
  intent?: ChatIntent;
  reply: string;
  possibleConditions?: string[];
  urgency?: UrgencyLevel;
  recommendedDepartmentId?: string;
  recommendedDoctorId?: string;
  suggestedPage?: string;
  careAdvice?: string[];
  followUpSuggestions?: string[];
  disclaimer?: string;
  error?: string;
}

interface ChatWidgetProps {
  onNavigate: (sectionId: string) => void;
  onSelectDoctor: (doctorId: string, deptId: string) => void;
  compactMode?: boolean;
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ChatWidget({
  onNavigate,
  onSelectDoctor,
  compactMode = false,
}: ChatWidgetProps) {
  const { currentUser, departments, doctors, schedules, newsArticles, bookings, hospitalContact } =
    useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const hotline = hospitalContact?.hotline || '1900 9095';
  const emergencyPhone = hospitalContact?.emergency || '0225 3859 135';
  const address =
    hospitalContact?.address ||
    'Thôn Bạch Đằng, Xã Thủy Sơn, Huyện Thủy Nguyên, Thành phố Hải Phòng';
  const email = hospitalContact?.email || 'bvdkthuynguyen@gmail.com';

  const buildWelcomeMessage = (): ChatMessage => ({
    id: 'welcome-msg',
    sender: 'support',
    text: currentUser
      ? `Xin chào ${currentUser.fullName}. Bạn cần gợi ý chuyên khoa phù hợp, tìm bác sĩ/phòng khám, kiểm tra lịch trống hay tra cứu lịch hẹn đã đặt? Hãy đặt câu hỏi cụ thể để tôi hỗ trợ ngay.`
      : 'Xin chào Quý khách. Quý khách cần gợi ý chuyên khoa khi đặt lịch, tìm bác sĩ/phòng khám, xem khung giờ trống hay hỏi thủ tục đăng ký BHYT? Hãy đặt câu hỏi cụ thể để tôi hỗ trợ nhanh chóng.',
    timestamp: formatTimeNow(),
    followUpSuggestions: [
      'Khám BHYT cần mang giấy tờ gì?',
      'Hôm nay còn lịch khám trống nào?',
      'Tôi bị sốt và ho 2 ngày nên đặt khoa nào?',
    ],
    actions: [
      {
        label: 'Đặt lịch khám ngay',
        onClick: () => {
          onNavigate('dat-lich');
          setIsOpen(false);
        },
        variant: 'primary',
      },
      {
        label: 'Tra cứu lịch hẹn',
        onClick: () => {
          onNavigate('tra-cuu');
          setIsOpen(false);
        },
        variant: 'secondary',
      },
    ],
  });

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([buildWelcomeMessage()]);
    }
  }, [currentUser?.id]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isOpen, messages, isLoading]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const buildUpcomingSlotsSummary = () => {
    const today = new Date().toISOString().split('T')[0];
    const upcoming = [...schedules]
      .filter((s) => s.date >= today)
      .sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`));

    if (upcoming.length === 0) return '';
    return upcoming
      .slice(0, 15)
      .map((s) => {
        const remaining = Math.max(0, s.maxPatients - s.currentPatients);
        const status = s.status || (remaining === 0 ? 'Đã đầy' : 'Đang mở');
        return `- ${s.date} | ${s.timeSlot} (${s.shiftType || 'Ca khám'}) | ${s.doctorName} | ${s.departmentName || 'Khoa Khám Bệnh'} | Phòng: ${s.room || 'Theo phân công'} | Còn ${remaining}/${s.maxPatients} lượt | ${status}`;
      })
      .join('\n');
  };

  const buildNewsSummary = () => {
    if (!newsArticles || newsArticles.length === 0) return '';
    return newsArticles
      .slice(0, 5)
      .map((n) => `- [${n.category}] ${n.title} (${n.publishDate}): ${(n.summary || '').slice(0, 140)}`)
      .join('\n');
  };

  const buildPatientSummary = () => {
    if (!currentUser) return '';
    if (currentUser.role !== 'Patient') {
      return `Người dùng đang đăng nhập với tài khoản nhân sự: ${currentUser.fullName} (Vai trò: ${currentUser.role}).`;
    }
    const myBookings = bookings
      .filter(
        (b) =>
          (currentUser.phone && b.patientPhone === currentUser.phone) ||
          b.patientPhone === currentUser.username ||
          b.patientName.toLowerCase() === currentUser.fullName.toLowerCase()
      )
      .sort((a, b) =>
        `${b.appointmentDate} ${b.appointmentTime}`.localeCompare(
          `${a.appointmentDate} ${a.appointmentTime}`
        )
      )
      .slice(0, 4);

    if (myBookings.length === 0) {
      return `Bệnh nhân: ${currentUser.fullName} (SĐT: ${currentUser.phone || currentUser.username}). Chưa có lịch khám nào trên hệ thống.`;
    }
    const bookingLines = myBookings
      .map(
        (b) =>
          `Phiếu ${b.id}: ${b.appointmentTime} ngày ${b.appointmentDate} | ${b.departmentName} | ${b.doctorName} | Trạng thái: ${b.status}`
      )
      .join('; ');
    return `Bệnh nhân: ${currentUser.fullName} (SĐT: ${currentUser.phone || currentUser.username}). Lịch khám gần đây: ${bookingLines}`;
  };

  const handleQuickTopic = (topicId: string, label: string) => {
    if (isLoading) return;

    if (topicId === 'symptom-prompt') {
      setMessages((prev) => [
        ...prev,
        {
          id: `usr-${Date.now()}`,
          sender: 'user',
          text: label,
          timestamp: formatTimeNow(),
        },
        {
          id: `rep-${Date.now() + 1}`,
          sender: 'support',
          text: 'Vui lòng mô tả sơ bộ triệu chứng bạn đang gặp (vị trí khó chịu, thời gian kéo dài, dấu hiệu kèm theo) để tôi gợi ý chuyên khoa phù hợp giúp bạn đặt lịch khám chính xác.',
          timestamp: formatTimeNow(),
          followUpSuggestions: [
            'Tôi bị sốt 38.5 độ, đau họng và ho 3 ngày',
            'Đau âm ỉ vùng thượng vị sau khi ăn',
            'Bé 4 tuổi ho có đờm và sổ mũi',
          ],
        },
      ]);
      inputRef.current?.focus();
      return;
    }

    if (topicId === 'today-slots') {
      const today = new Date().toISOString().split('T')[0];
      const available = schedules.filter(
        (s) =>
          s.date === today &&
          (s.status || 'Đang mở') === 'Đang mở' &&
          s.currentPatients < s.maxPatients
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `usr-${Date.now()}`,
          sender: 'user',
          text: label,
          timestamp: formatTimeNow(),
        },
        available.length > 0
          ? {
              id: `rep-${Date.now() + 1}`,
              sender: 'support',
              text: `Hôm nay hiện còn ${available.length} ca khám đang mở nhận đăng ký:`,
              timestamp: formatTimeNow(),
              details: available.slice(0, 6).map((s) => {
                const remaining = s.maxPatients - s.currentPatients;
                return `${s.timeSlot} · ${s.doctorName} (${s.departmentName || 'Khoa Khám Bệnh'}) — còn ${remaining}/${s.maxPatients} lượt`;
              }),
              actions: [
                {
                  label: 'Chuyển tới Đặt lịch khám',
                  onClick: () => {
                    onNavigate('dat-lich');
                    setIsOpen(false);
                  },
                  variant: 'primary',
                },
              ],
            }
          : {
              id: `rep-${Date.now() + 1}`,
              sender: 'support',
              text: 'Các khung giờ khám trong ngày hôm nay hiện đã kín hoặc chưa mở thêm. Quý khách có thể chọn ngày tiếp theo trong biểu mẫu Đặt lịch.',
              timestamp: formatTimeNow(),
              actions: [
                {
                  label: 'Mở biểu mẫu Đặt lịch',
                  onClick: () => {
                    onNavigate('dat-lich');
                    setIsOpen(false);
                  },
                  variant: 'primary',
                },
              ],
            },
      ]);
      return;
    }

    if (topicId === 'lookup') {
      setMessages((prev) => [
        ...prev,
        {
          id: `usr-${Date.now()}`,
          sender: 'user',
          text: label,
          timestamp: formatTimeNow(),
        },
        {
          id: `rep-${Date.now() + 1}`,
          sender: 'support',
          text: 'Quý khách vào mục "Tra Cứu Lịch Hẹn" rồi nhập Mã phiếu khám (DK-...), Số điện thoại, CCCD hoặc mã BHYT đã đăng ký để xem trạng thái duyệt, số thứ tự tiếp đón, phòng khám và mã QR check-in.',
          timestamp: formatTimeNow(),
          actions: [
            {
              label: 'Đi tới Tra cứu lịch hẹn',
              onClick: () => {
                onNavigate('tra-cuu');
                setIsOpen(false);
              },
              variant: 'primary',
            },
          ],
        },
      ]);
      return;
    }

    if (topicId === 'contact') {
      setMessages((prev) => [
        ...prev,
        {
          id: `usr-${Date.now()}`,
          sender: 'user',
          text: label,
          timestamp: formatTimeNow(),
        },
        {
          id: `rep-${Date.now() + 1}`,
          sender: 'support',
          text: 'Bệnh viện Đa khoa Thủy Nguyên tiếp đón khám hành chính từ Thứ 2 đến Thứ 6 (07:00 – 11:30 và 13:30 – 17:00) và trực Cấp cứu 24/7 tất cả các ngày.',
          timestamp: formatTimeNow(),
          details: [
            `Tổng đài CSKH: ${hotline} · Cấp cứu 24/7: ${emergencyPhone}`,
            'Tiếp nhận BHYT, VssID và CCCD gắn chíp tại ki-ốt & quầy lễ tân',
            `Địa chỉ: ${address} · Email: ${email}`,
          ],
        },
      ]);
      return;
    }

    if (topicId === 'emergency') {
      setMessages((prev) => [
        ...prev,
        {
          id: `usr-${Date.now()}`,
          sender: 'user',
          text: label,
          timestamp: formatTimeNow(),
        },
        {
          id: `rep-${Date.now() + 1}`,
          sender: 'support',
          urgency: 'emergency',
          text: 'Trường hợp cần cấp cứu khẩn cấp, xin gọi ngay đường dây nóng Cấp cứu 24/7 hoặc đến thẳng Khoa Cấp Cứu Hồi Sức Tích Cực Chống Độc.',
          timestamp: formatTimeNow(),
          details: [
            `Cấp cứu 24/7: ${emergencyPhone}`,
            'Vị trí: Tầng 1 – khu nhà C & Tầng 1 – khu nhà B',
            `Địa chỉ: ${address}`,
          ],
        },
      ]);
    }
  };

  const sendToDiagnosisApi = async (textToSend: string, isRetry = false) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome-msg' && !m.isError)
      .filter((m, idx, arr) => !(isRetry && idx === arr.length - 1 && m.sender === 'user' && m.text === trimmed))
      .slice(-6)
      .map((m) => {
        if (m.sender === 'user') {
          return { sender: 'user' as const, text: m.text };
        }
        const extra: string[] = [];
        if (m.recommendedDeptName) extra.push(`Khoa gợi ý: ${m.recommendedDeptName}`);
        if (m.possibleConditions && m.possibleConditions.length > 0) {
          extra.push(`Khả năng: ${m.possibleConditions.join(', ')}`);
        }
        if (m.details && m.details.length > 0) {
          extra.push(`Chi tiết: ${m.details.join('; ')}`);
        }
        return {
          sender: 'support' as const,
          text: extra.length > 0 ? `${m.text}\n[${extra.join(' | ')}]` : m.text,
        };
      });

    if (isRetry) {
      setMessages((prev) => prev.filter((m) => !m.isError));
    } else {
      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        timestamp: formatTimeNow(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    }
    setIsLoading(true);

    const requestBody = JSON.stringify({
      message: trimmed,
      history: historyPayload,
      departments: departments.slice(0, 25).map((d) => ({
        id: d.id,
        name: d.name,
        description: (d.description || '').slice(0, 160),
        highlights: (d.highlights || []).slice(0, 3),
        rooms: (d.rooms || []).slice(0, 6),
      })),
      doctors: doctors.slice(0, 40).map((d) => ({
        id: d.id,
        name: d.name,
        title: d.title,
        specialtyId: d.specialtyId,
        specialtyName: d.specialtyName,
        room: d.room,
        experience: (d.experience || '').slice(0, 60),
        workStatus: d.workStatus,
      })),
      availableSlotsSummary: buildUpcomingSlotsSummary(),
      newsSummary: buildNewsSummary(),
      patientSummary: buildPatientSummary(),
      hospitalContact: {
        hotline,
        emergency: emergencyPhone,
        address,
        email,
      },
    });

    const performFetch = async (): Promise<{ response: Response; rawBody: string }> => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 28000);
      try {
        const response = await fetch('/api/chat-diagnosis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
          signal: controller.signal,
        });
        const rawBody = await response.text();
        return { response, rawBody };
      } finally {
        clearTimeout(timeoutId);
      }
    };

    try {
      let { response, rawBody } = await performFetch();

      const looksLikeTransientGateway = (resp: Response, body: string) =>
        resp.status === 502 ||
        resp.status === 503 ||
        resp.status === 504 ||
        body.trimStart().startsWith('<') ||
        body.includes('Starting Server');

      const retryDelays = [1000, 1800];
      for (const delay of retryDelays) {
        if (!looksLikeTransientGateway(response, rawBody)) break;
        await new Promise((resolve) => setTimeout(resolve, delay));
        ({ response, rawBody } = await performFetch());
      }

      let data: DiagnosisApiResponse;
      try {
        data = JSON.parse(rawBody) as DiagnosisApiResponse;
      } catch {
        if (response.status === 404) {
          throw new Error(
            'Chưa tìm thấy API trợ lý AI (/api/chat-diagnosis). Nếu đang mở từ Vercel, hãy đẩy code mới nhất lên Git để Vercel cập nhật thư mục api.'
          );
        }
        throw new Error(
          `Máy chủ đang khởi động lại hoặc kết nối tạm gián đoạn (HTTP ${response.status}). Quý khách vui lòng bấm "Thử gửi lại" sau vài giây.`
        );
      }

      if (!response.ok) {
        throw new Error(data.error || 'Không thể kết nối tới dịch vụ trợ lý AI.');
      }

      const actions: ChatAction[] = [];
      const matchedDoctor = data.recommendedDoctorId
        ? doctors.find((d) => d.id === data.recommendedDoctorId)
        : undefined;
      const matchedDept = data.recommendedDepartmentId
        ? departments.find((d) => d.id === data.recommendedDepartmentId)
        : matchedDoctor
          ? departments.find((d) => d.id === matchedDoctor.specialtyId)
          : undefined;

      if (matchedDoctor && matchedDept) {
        actions.push({
          label: `Đặt lịch ${matchedDoctor.name}`,
          onClick: () => {
            onSelectDoctor(matchedDoctor.id, matchedDept.id);
            setIsOpen(false);
          },
          variant: 'primary',
        });
      } else if (matchedDept) {
        const deptDoc = doctors.find((doc) => doc.specialtyId === matchedDept.id);
        actions.push({
          label: `Đặt lịch ${matchedDept.name}`,
          onClick: () => {
            if (deptDoc) {
              onSelectDoctor(deptDoc.id, matchedDept.id);
            } else {
              onNavigate('dat-lich');
            }
            setIsOpen(false);
          },
          variant: 'primary',
        });
      } else if (data.suggestedPage === 'tra-cuu') {
        actions.push({
          label: 'Đi tới Tra cứu lịch hẹn',
          onClick: () => {
            onNavigate('tra-cuu');
            setIsOpen(false);
          },
          variant: 'primary',
        });
      } else if (data.suggestedPage === 'gioi-thieu') {
        actions.push({
          label: 'Xem Khoa & Đội ngũ Bác sĩ',
          onClick: () => {
            onNavigate('gioi-thieu');
            setIsOpen(false);
          },
          variant: 'primary',
        });
      } else if (data.suggestedPage === 'tin-tuc') {
        actions.push({
          label: 'Xem Tin tức & Thông báo',
          onClick: () => {
            onNavigate('tin-tuc');
            setIsOpen(false);
          },
          variant: 'primary',
        });
      } else if (
        data.suggestedPage === 'dat-lich' ||
        (data.possibleConditions && data.possibleConditions.length > 0)
      ) {
        actions.push({
          label: 'Đặt lịch khám ngay',
          onClick: () => {
            onNavigate('dat-lich');
            setIsOpen(false);
          },
          variant: 'primary',
        });
      }

      if (data.urgency === 'emergency') {
        actions.push({
          label: `Gọi cấp cứu ${emergencyPhone}`,
          onClick: () => {
            window.location.href = `tel:${emergencyPhone.replace(/\s+/g, '')}`;
          },
          variant: 'secondary',
        });
      }

      const supportMsg: ChatMessage = {
        id: `rep-${Date.now()}`,
        sender: 'support',
        text: data.reply,
        timestamp: formatTimeNow(),
        intent: data.intent,
        urgency: data.urgency || 'routine',
        recommendedDeptName: matchedDept?.name,
        possibleConditions: data.possibleConditions,
        details: data.careAdvice,
        followUpSuggestions: data.followUpSuggestions,
        disclaimer: data.disclaimer || undefined,
        actions: actions.length > 0 ? actions : undefined,
      };

      setMessages((prev) => [...prev, supportMsg]);
    } catch (error) {
      const errMsg =
        error instanceof Error
          ? error.message
          : 'Không thể kết nối tới hệ thống phân tích trợ lý.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'support',
          isError: true,
          text: errMsg,
          timestamp: formatTimeNow(),
          details: [
            `Tổng đài tư vấn CSKH: ${hotline}`,
            `Cấp cứu khẩn cấp 24/7: ${emergencyPhone}`,
          ],
          actions: [
            {
              label: 'Thử gửi lại',
              onClick: () => {
                sendToDiagnosisApi(trimmed, true);
              },
              variant: 'primary',
            },
            {
              label: 'Đặt lịch khám trực tiếp',
              onClick: () => {
                onNavigate('dat-lich');
                setIsOpen(false);
              },
              variant: 'secondary',
            },
          ],
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendToDiagnosisApi(input);
  };

  const handleReset = () => {
    if (isLoading) return;
    setMessages([buildWelcomeMessage()]);
  };

  const quickTopics = [
    { id: 'symptom-prompt', label: 'Gợi ý chuyên khoa khám', icon: Activity },
    { id: 'today-slots', label: 'Lịch trống hôm nay', icon: Clock },
    { id: 'booking', label: 'Đặt lịch khám', icon: CalendarCheck, navigateTo: 'dat-lich' },
    { id: 'lookup', label: 'Tra cứu lịch hẹn', icon: Search },
    { id: 'contact', label: 'Giờ làm việc & Liên hệ', icon: Building2 },
    { id: 'emergency', label: 'Cấp cứu 24/7', icon: Phone },
  ];

  const renderUrgencyBanner = (urgency?: UrgencyLevel) => {
    if (urgency === 'emergency') {
      return (
        <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-800 flex items-center gap-1.5 text-xs font-semibold">
          <AlertTriangle size={14} className="text-red-600 shrink-0" />
          <span>Khuyến cáo: Cần kiểm tra / Cấp cứu ngay (24/7)</span>
        </div>
      );
    }
    if (urgency === 'soon') {
      return (
        <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-1.5 text-xs font-semibold">
          <Stethoscope size={14} className="text-amber-600 shrink-0" />
          <span>Khuyến cáo: Nên đi khám bác sĩ sớm (24–48 giờ)</span>
        </div>
      );
    }
    return null;
  };

  const lastSupportMsgId = [...messages].reverse().find((m) => m.sender === 'support')?.id;

  return (
    <div
      className={`fixed ${compactMode ? 'bottom-4 right-4' : 'bottom-5 right-5'} ${
        isOpen ? 'z-[60]' : 'z-40'
      } flex flex-col items-end`}
    >
      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="hospital-support-chatbox"
            aria-label="Hộp thoại tư vấn triệu chứng và hỗ trợ Bệnh viện Đa khoa Thủy Nguyên"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mb-3 w-[calc(100vw-2rem)] sm:w-[410px] h-[560px] max-h-[calc(100vh-6rem)] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden text-left"
          >
            {/* Chatbox Header */}
            <div className="bg-gradient-to-r from-teal-700 to-emerald-700 text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 bg-white/15 rounded-xl shrink-0">
                  <HeartPulse size={20} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold leading-tight truncate">
                    Trợ lý Đặt lịch &amp; Hỗ trợ
                  </h2>
                  <p className="text-[11px] text-teal-100 truncate">
                    Bệnh viện Đa khoa Thủy Nguyên
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isLoading}
                  title="Làm mới cuộc trò chuyện"
                  aria-label="Làm mới cuộc trò chuyện"
                  className="p-2 rounded-lg text-teal-100 hover:text-white hover:bg-white/15 disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <RotateCcw size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Đóng hộp thoại"
                  aria-label="Đóng hộp thoại"
                  className="p-2 rounded-lg text-teal-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Quick Topics Bar */}
            <div className="px-3 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto custom-scrollbar-panel shrink-0">
              {quickTopics.map((topic) => {
                const Icon = topic.icon;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      if (topic.navigateTo) {
                        onNavigate(topic.navigateTo);
                        setIsOpen(false);
                      } else {
                        handleQuickTopic(topic.id, topic.label);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-teal-50 disabled:opacity-50 text-slate-700 hover:text-teal-700 border border-slate-200 hover:border-teal-300 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                  >
                    <Icon size={13} className="text-teal-600 shrink-0" />
                    <span>{topic.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white custom-scrollbar-panel">
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                const showFollowUps =
                  !isUser &&
                  !isLoading &&
                  msg.id === lastSupportMsgId &&
                  msg.followUpSuggestions &&
                  msg.followUpSuggestions.length > 0;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        isUser
                          ? 'bg-teal-600 text-white rounded-br-sm'
                          : msg.isError
                            ? 'bg-red-50 text-red-900 border border-red-200 rounded-bl-sm'
                            : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                      }`}
                    >
                      {!isUser && renderUrgencyBanner(msg.urgency)}

                      <p className="whitespace-pre-line">{msg.text}</p>

                      {msg.possibleConditions && msg.possibleConditions.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200/90">
                          <p className="text-[11px] font-semibold text-slate-600 mb-1">
                            Thông tin lưu ý trước khi đặt lịch:
                          </p>
                          <ul className="space-y-1 text-xs text-slate-800">
                            {msg.possibleConditions.map((cond, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-teal-700 font-bold select-none">•</span>
                                <span className="font-medium">{cond}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {msg.details && msg.details.length > 0 && (
                        <ul className="mt-2 pt-2 border-t border-slate-200/80 space-y-1 text-xs text-slate-700">
                          {msg.details.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-teal-600 font-bold select-none">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {msg.disclaimer && (
                        <p className="mt-2 pt-2 border-t border-slate-200/70 text-[11px] text-slate-500 leading-snug">
                          {msg.disclaimer}
                        </p>
                      )}

                      {msg.actions && msg.actions.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {msg.actions.map((action, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={action.onClick}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                                action.variant === 'primary'
                                  ? 'bg-teal-600 hover:bg-teal-700 text-white'
                                  : 'bg-white hover:bg-slate-50 text-teal-700 border border-slate-200'
                              }`}
                            >
                              <span>{action.label}</span>
                              <ArrowRight size={12} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {showFollowUps && (
                      <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                        {msg.followUpSuggestions!.map((q, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => sendToDiagnosisApi(q)}
                            className="px-2.5 py-1 rounded-lg bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-[11px] font-medium text-teal-700 transition-colors cursor-pointer text-left"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    )}

                    <span className="mt-1 px-1 text-[11px] text-slate-400 tabular-nums">
                      {isUser ? 'Bạn' : 'Trợ lý y tế'} · {msg.timestamp}
                    </span>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex flex-col items-start">
                  <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 bg-slate-100 text-slate-600 text-xs flex items-center gap-2">
                    <Loader2 size={14} className="animate-spin text-teal-600" />
                    <span>Đang phân tích câu hỏi...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Composer Form */}
            <form
              onSubmit={handleSubmit}
              className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
                placeholder="Hỏi lịch khám, bác sĩ, BHYT hoặc mô tả triệu chứng..."
                aria-label="Nhập triệu chứng hoặc nội dung tin nhắn"
                className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 disabled:bg-slate-100 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label="Gửi tin nhắn"
                className="min-w-[40px] min-h-[40px] px-3 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                {isLoading ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Bottom-Right Floating Launcher Button */}
      <button
        id="chatbox-launcher-btn"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Thu gọn hộp thoại hỗ trợ' : 'Mở trợ lý đặt lịch và hỗ trợ'}
        title="Trợ lý Đặt lịch & Tư vấn"
        className={`${
          compactMode && !isOpen
            ? 'w-11 h-11 rounded-full justify-center p-0'
            : 'h-12 px-3.5 sm:px-4 rounded-2xl'
        } bg-teal-700 hover:bg-teal-800 text-white shadow-lg shadow-teal-900/20 border border-teal-600/30 flex items-center gap-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2`}
      >
        {isOpen ? (
          <>
            <X size={20} />
            <span className="hidden sm:inline">Đóng hỗ trợ</span>
          </>
        ) : (
          <>
            <MessageSquare size={compactMode ? 18 : 20} />
            {!compactMode && <span className="hidden sm:inline">Trợ lý Đặt lịch &amp; Tư vấn</span>}
          </>
        )}
      </button>
    </div>
  );
}
