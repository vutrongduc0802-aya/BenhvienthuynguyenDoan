/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Header from './components/Header';
import Hero from './components/Hero';
import Stats from './components/Stats';
import Departments from './components/Departments';
import Doctors from './components/Doctors';
import BookingForm from './components/BookingForm';
import ResultsLookup from './components/ResultsLookup';
import NewsSection from './components/NewsSection';
import Footer from './components/Footer';
import { NewsCategoryId } from './types';

// Portals dynamic imports
import PatientPortal from './components/PatientPortal';
import DoctorPortal from './components/DoctorPortal';
import ReceptionistPortal, { ReceptionSection } from './components/ReceptionistPortal';
import AdminPortal, { AdminTabId } from './components/AdminPortal';
import ScheduleDetailPage from './components/ScheduleDetailPage';
import SchedulesFullTablePage from './components/SchedulesFullTablePage';
import ChatWidget from './components/ChatWidget';
import FloatingCallWidget from './components/FloatingCallWidget';
import {
  LayoutDashboard,
  Home,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Info,
  X,
  Building2,
  CalendarCheck,
  FileSearch,
  Newspaper,
  ArrowRight,
  Stethoscope,
  Users,
} from 'lucide-react';

function getInitialNewsRoute(): {
  section: string;
  category: NewsCategoryId | null;
  articleId: string | null;
} {
  if (typeof window === 'undefined') {
    return { section: 'trang-chu', category: null, articleId: null };
  }
  const params = new URLSearchParams(window.location.search);
  const page = params.get('page');
  const rawCat = params.get('category');
  const article = params.get('article');
  const validCat: NewsCategoryId | null =
    rawCat === 'tin-tuc' || rawCat === 'kien-thuc' || rawCat === 'thong-bao'
      ? rawCat
      : null;

  if (page === 'tin-tuc' || article || validCat) {
    return { section: 'tin-tuc', category: validCat, articleId: article || null };
  }
  return { section: 'trang-chu', category: null, articleId: null };
}

function AppContent() {
  const { currentUser, logout, toast, notify, dismissToast, siteContent } = useApp();
  const initialRoute = getInitialNewsRoute();
  const [activeSection, setActiveSection] = useState(initialRoute.section);
  const [newsCategorySlug, setNewsCategorySlug] = useState<NewsCategoryId | null>(initialRoute.category);
  const [newsArticleId, setNewsArticleId] = useState<string | null>(initialRoute.articleId);
  const [bookedDoctorId, setBookedDoctorId] = useState('');
  const [bookedDeptId, setBookedDeptId] = useState('');
  const [detailScheduleId, setDetailScheduleId] = useState<string | null>(null);
  const [scheduleDetailReturnSection, setScheduleDetailReturnSection] = useState<'member-portal' | 'chi-tiet-bang-lich-truc'>('member-portal');
  const [adminTab, setAdminTab] = useState<AdminTabId>('stats');
  const [receptionSection, setReceptionSection] = useState<ReceptionSection>('bookings');

  const handleOpenScheduleDetail = (
    scheduleId: string,
    returnTo: 'member-portal' | 'chi-tiet-bang-lich-truc' = 'member-portal'
  ) => {
    setDetailScheduleId(scheduleId);
    setScheduleDetailReturnSection(returnTo);
    setActiveSection('chi-tiet-ca-truc');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenFullSchedulesTable = () => {
    setActiveSection('chi-tiet-bang-lich-truc');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Scroll cleanly to an anchor inside the Giới Thiệu page
  const scrollToAnchor = (anchorId: string) => {
    const attemptScroll = () => {
      const element = document.getElementById(anchorId);
      if (element) {
        const yOffset = -80;
        const y = element.getBoundingClientRect().top + window.scrollY + yOffset;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    };
    if (document.getElementById(anchorId)) {
      attemptScroll();
    } else {
      setTimeout(attemptScroll, 80);
    }
  };

  // Sync URL query params for shareable News / Category / Article subpages
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (activeSection === 'tin-tuc') {
      url.searchParams.set('page', 'tin-tuc');
      if (newsCategorySlug) {
        url.searchParams.set('category', newsCategorySlug);
      } else {
        url.searchParams.delete('category');
      }
      if (newsArticleId) {
        url.searchParams.set('article', newsArticleId);
      } else {
        url.searchParams.delete('article');
      }
    } else {
      url.searchParams.delete('page');
      url.searchParams.delete('category');
      url.searchParams.delete('article');
    }
    window.history.replaceState({}, '', url.toString());
  }, [activeSection, newsCategorySlug, newsArticleId]);

  // Handle page navigation across separate views & subsection anchors
  const handleNavigate = (sectionId: string) => {
    if (sectionId === 'lien-he') {
      window.dispatchEvent(new CustomEvent('open-contact-widget'));
      return;
    }

    if (sectionId === 'khoa-phong' || sectionId === 'bac-si') {
      setActiveSection('gioi-thieu');
      scrollToAnchor(sectionId);
      return;
    }

    if (sectionId === 'tin-tuc') {
      setNewsCategorySlug(null);
      setNewsArticleId(null);
    }

    setActiveSection(sectionId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Callback when patient selects a specific doctor from doctor grid
  const handleSelectDoctor = (doctorId: string, deptId: string) => {
    setBookedDoctorId(doctorId);
    setBookedDeptId(deptId);

    // Auto navigate to the booking page
    handleNavigate('dat-lich');
  };

  // Clear choices of preselected doctor after form registers
  const handleClearChoices = () => {
    setBookedDoctorId('');
    setBookedDeptId('');
  };

  // Force scroll to top when entering member portal
  useEffect(() => {
    if (currentUser && activeSection === 'member-portal') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentUser, activeSection]);

  const quickPageIconMap: Record<string, typeof Building2> = {
    'gioi-thieu': Building2,
    'dat-lich': CalendarCheck,
    'tra-cuu': FileSearch,
    'tin-tuc': Newspaper,
  };

  const homeQuickPages = siteContent.home.quickPages.map((item) => ({
    ...item,
    icon: quickPageIconMap[item.id] || Building2,
  }));

  const homeTrustStats = siteContent.home.trustStats;
  const isCompactFloatingUi =
    activeSection === 'member-portal' ||
    activeSection === 'chi-tiet-bang-lich-truc' ||
    activeSection === 'chi-tiet-ca-truc';

  return (
    <div className="min-h-screen bg-slate-50 font-sans antialiased text-slate-800 flex flex-col justify-between selection:bg-teal-600 selection:text-white">
      {/* Dynamic Navigation Header */}
      <Header activeSection={activeSection} onNavigate={handleNavigate} />

      {/* Main Single Page View Container */}
      <main className="flex-1 w-full flex flex-col">
        {activeSection === 'member-portal' && currentUser ? (
          // RENDER USER PORTAL WORKFLOW
          <div className="w-full max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 pb-28 space-y-6">
            <div className="print:hidden flex justify-between items-center bg-white p-4.5 rounded-2xl border border-slate-200 shadow-sm flex-wrap gap-2">
              <div className="flex items-center gap-3 text-left">
                <span className="p-2.5 bg-teal-50 text-teal-700 rounded-xl">
                  <LayoutDashboard size={20} />
                </span>
                <div>
                  <h1 className="text-sm font-extrabold text-slate-900 uppercase tracking-tight">Cổng Nghiệp Vụ Bệnh Viện</h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tài khoản: <strong className="text-teal-700">{currentUser.fullName}</strong> · Vai trò:{' '}
                    <span className="text-slate-700 font-semibold">
                      {currentUser.role === 'Admin' ? 'Hệ thống Quản trị' : ''}
                      {currentUser.role === 'Doctor' ? 'Bác sĩ Chuyên khoa' : ''}
                      {currentUser.role === 'Receptionist' ? 'Lễ tân / Đón tiếp' : ''}
                      {currentUser.role === 'Patient' ? 'Bệnh nhân y tế' : ''}
                    </span>
                  </p>
                </div>
              </div>

              {/* Action utility bar in portal */}
              <div className="flex gap-2">
                <button
                  onClick={() => handleNavigate('trang-chu')}
                  className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <Home size={14} />
                  <span>Về trang chủ</span>
                </button>
                <button
                  onClick={() => {
                    logout();
                    handleNavigate('trang-chu');
                    notify('Đã đăng xuất tài khoản thành công!', 'success');
                  }}
                  className="px-3.5 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-bold rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <LogOut size={14} />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>

            {/* DYNAMICALLY LOAD THE SPECIFIC PORTAL ACCORDING TO ACTUAL ROLE */}
            {currentUser.role === 'Patient' && <PatientPortal />}
            {currentUser.role === 'Doctor' && (
              <DoctorPortal
                onViewScheduleDetail={(id) => handleOpenScheduleDetail(id, 'member-portal')}
                onViewFullSchedulesTable={handleOpenFullSchedulesTable}
              />
            )}
            {currentUser.role === 'Receptionist' && (
              <ReceptionistPortal
                activeSection={receptionSection}
                onSectionChange={setReceptionSection}
                onViewScheduleDetail={(id) => handleOpenScheduleDetail(id, 'member-portal')}
                onViewFullSchedulesTable={handleOpenFullSchedulesTable}
              />
            )}
            {currentUser.role === 'Admin' && (
              <AdminPortal
                activeTab={adminTab}
                onTabChange={setAdminTab}
                onViewScheduleDetail={(id) => handleOpenScheduleDetail(id, 'member-portal')}
                onViewFullSchedulesTable={handleOpenFullSchedulesTable}
              />
            )}
          </div>
        ) : activeSection === 'chi-tiet-bang-lich-truc' ? (
          // TRANG CHI TIẾT TOÀN BỘ BẢNG LỊCH TRỰC & CA TRỰC
          <div className="w-full">
            <SchedulesFullTablePage
              canManage={currentUser?.role === 'Admin'}
              onBack={() => {
                setActiveSection('member-portal');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onViewScheduleDetail={(id) =>
                handleOpenScheduleDetail(id, 'chi-tiet-bang-lich-truc')
              }
            />
          </div>
        ) : activeSection === 'chi-tiet-ca-truc' && detailScheduleId ? (
          // TRANG CHI TIẾT LỊCH TRỰC & CA TRỰC RIÊNG BIỆT
          <div className="w-full">
            <ScheduleDetailPage
              scheduleId={detailScheduleId}
              onBack={() => {
                setActiveSection(scheduleDetailReturnSection);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        ) : activeSection === 'gioi-thieu' ? (
          // TRANG GIỚI THIỆU (GỘP GIỚI THIỆU CHUNG + PHÒNG KHÁM + ĐỘI NGŨ BÁC SĨ)
          <div id="gioi-thieu" className="w-full">
            <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950 text-white py-12 md:py-14 border-b border-slate-800">
              <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6 text-left">
                <div className="space-y-2.5 max-w-2xl">
                  <span className="text-xs font-bold tracking-widest uppercase text-emerald-300 block">
                    {siteContent.intro.bannerEyebrow}
                  </span>
                  <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight leading-tight text-white">
                    {siteContent.intro.bannerTitle}
                  </h1>
                  <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
                    {siteContent.intro.bannerDescription}
                  </p>
                </div>

                {/* In-page anchor jump links */}
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollToAnchor('gioi-thieu-tong-quan')}
                    className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 min-h-[40px]"
                  >
                    <Building2 size={14} className="text-emerald-300" />
                    <span>Giới Thiệu Chung</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToAnchor('khoa-phong')}
                    className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 min-h-[40px]"
                  >
                    <Stethoscope size={14} className="text-emerald-300" />
                    <span>Khoa Phòng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToAnchor('bac-si')}
                    className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 min-h-[40px]"
                  >
                    <Users size={14} className="text-emerald-300" />
                    <span>Đội Ngũ Bác Sĩ</span>
                  </button>
                </div>
              </div>
            </div>

            <Stats />
            <Departments />
            <Doctors onSelectDoctor={handleSelectDoctor} />
          </div>
        ) : activeSection === 'tra-cuu' ? (
          // TRANG TRA CỨU LỊCH HẸN KHÁM
          <div className="w-full">
            <ResultsLookup />
          </div>
        ) : activeSection === 'tin-tuc' ? (
          // TRANG TIN TỨC (CÓ TRANG CON DANH MỤC & TRANG CON BÀI VIẾT)
          <div className="w-full">
            <NewsSection
              selectedCategory={newsCategorySlug}
              selectedArticleId={newsArticleId}
              onSelectCategory={(cat) => {
                setNewsCategorySlug(cat);
                setNewsArticleId(null);
              }}
              onSelectArticle={(articleId, cat) => {
                if (cat !== undefined) {
                  setNewsCategorySlug(cat);
                }
                setNewsArticleId(articleId);
              }}
              onNavigateHome={() => handleNavigate('trang-chu')}
            />
          </div>
        ) : activeSection === 'dat-lich' ? (
          // TRANG ĐẶT LỊCH HẸN / ĐĂNG KÝ LỊCH KHÁM
          <div className="w-full">
            <BookingForm
              selectedDoctorId={bookedDoctorId}
              selectedDeptId={bookedDeptId}
              clearSelection={handleClearChoices}
            />
          </div>
        ) : (
          // TRANG CHỦ
          <div id="trang-chu" className="w-full">
            <Hero onBtnClick={handleNavigate} />

            {/* Clean Hospital Key Numbers Strip */}
            <section className="bg-slate-900 text-white border-b border-slate-800">
              <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
                {homeTrustStats.map((stat, idx) => (
                  <div key={idx} className="pt-3 lg:pt-0 lg:pl-6 first:pt-0 first:pl-0 text-left">
                    <div className="text-2xl md:text-3xl font-extrabold text-emerald-400 font-mono tabular-nums">
                      {stat.number}
                    </div>
                    <div className="text-xs font-medium text-slate-300 mt-1">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Dedicated Home Quick-Access Grid to the Separate Pages */}
            <section className="py-16 md:py-20 bg-white border-b border-slate-100">
              <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8">
                <div className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
                  <span className="text-xs font-bold text-teal-700 uppercase tracking-widest block">
                    {siteContent.home.quickAccessEyebrow}
                  </span>
                  <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                    {siteContent.home.quickAccessTitle}
                  </h2>
                  <p className="text-xs md:text-sm text-slate-500 leading-relaxed">
                    {siteContent.home.quickAccessDescription}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {homeQuickPages.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleNavigate(item.id)}
                        className="p-6 bg-slate-50/70 hover:bg-white border border-slate-200 hover:border-teal-400 rounded-2xl transition-all duration-200 hover:shadow-md cursor-pointer flex flex-col justify-between text-left group"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-5">
                            <div className="p-3 bg-teal-50 text-teal-700 rounded-xl group-hover:bg-teal-600 group-hover:text-white transition-colors">
                              <Icon size={20} />
                            </div>
                            <span className="font-mono text-xs font-bold text-slate-400 group-hover:text-teal-600 tabular-nums">
                              {item.step}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900 mb-2 group-hover:text-teal-700 transition-colors">
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-500 leading-relaxed mb-5">
                            {item.desc}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 group-hover:text-teal-800">
                          <span>{item.cta}</span>
                          <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Bottom Footer block */}
      <Footer onNavigate={handleNavigate} />

      {/* Floating Call / Contact widget right above the AI Chatbox */}
      <FloatingCallWidget compactMode={isCompactFloatingUi} />

      {/* Bottom-right floating patient support & AI booking assistant chatbox */}
      <ChatWidget
        onNavigate={handleNavigate}
        onSelectDoctor={handleSelectDoctor}
        compactMode={isCompactFloatingUi}
      />

      {/* Global non-blocking notification toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-5 z-[1000] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-xs max-w-sm border ${
            toast.type === 'error'
              ? 'bg-red-950 text-white border-red-800'
              : toast.type === 'success'
              ? 'bg-slate-900 text-white border-emerald-700/60'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          <span
            className={`p-1 rounded-full shrink-0 ${
              toast.type === 'error'
                ? 'bg-red-500 text-white'
                : toast.type === 'success'
                ? 'bg-emerald-500 text-white'
                : 'bg-sky-500 text-white'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle size={13} />
            ) : toast.type === 'success' ? (
              <CheckCircle2 size={13} />
            ) : (
              <Info size={13} />
            )}
          </span>
          <p className="font-semibold leading-snug pr-1">{toast.message}</p>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Đóng thông báo"
            className="text-slate-300 hover:text-white ml-auto cursor-pointer p-0.5"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
