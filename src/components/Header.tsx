/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Phone, Mail, Clock, Menu, X, HeartPulse, LogOut, User, LogIn, LayoutDashboard } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import LoginModal from './LoginModal';

interface HeaderProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

export default function Header({ activeSection, onNavigate }: HeaderProps) {
  const { currentUser, logout, hospitalContact, notify } = useApp();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 32);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { id: 'trang-chu', label: 'Trang Chủ' },
    { id: 'gioi-thieu', label: 'Giới Thiệu' },
    { id: 'dat-lich', label: 'Đăng Ký Lịch Khám' },
    { id: 'tra-cuu', label: 'Tra Cứu Lịch Hẹn' },
    { id: 'tin-tuc', label: 'Tin Tức' },
  ];

  const handleNavClick = (id: string) => {
    if (id === 'member-portal') {
      if (!currentUser) {
        setIsLoginModalOpen(true);
      } else {
        onNavigate('member-portal');
      }
    } else {
      onNavigate(id);
    }
    setIsMobileMenuOpen(false);
  };

  const handleClickLogout = () => {
    logout();
    onNavigate('trang-chu');
    notify('Đã đăng xuất tài khoản thành công!', 'success');
  };

  return (
    <header className="w-full relative z-50">
      {/* Top Bar for Contacts and Announcements */}
      <div className="bg-slate-900 text-slate-200 text-xs py-2 border-b border-slate-800 hidden md:block">
        <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 flex justify-between items-center text-left">
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5 font-medium tracking-wide">
              <Phone size={13} className="text-teal-400" />
              Tổng đài CSKH: <strong className="text-white font-semibold tabular-nums">{hospitalContact?.hotline || '1900 9095'}</strong>
              <span className="text-slate-600 mx-1">·</span>
              Cấp cứu 24/7: <strong className="text-emerald-400 font-semibold tabular-nums">{hospitalContact?.emergency || '0225 3859 135'}</strong>
            </span>
            <span className="h-3 w-px bg-slate-700" />
            <span className="flex items-center gap-1.5 text-slate-300">
              <Mail size={13} className="text-teal-400" />
              {hospitalContact?.email || 'bvdkthuynguyen@gmail.com'}
            </span>
          </div>
          <div className="flex items-center gap-4 text-slate-300">
            <div className="flex items-center gap-1.5">
              <Clock size={13} className="text-teal-400" />
              <span>Thứ 2 - Thứ 6: 7:00 - 17:00 | Cấp cứu: 24/7</span>
            </div>
            {currentUser && (
              <div className="flex items-center gap-2.5 border-l border-slate-700 pl-4">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
                  <User size={12} className="text-teal-400" />
                  <span>{currentUser.fullName}</span>
                </span>
                <button
                  onClick={handleClickLogout}
                  className="text-rose-300 hover:text-rose-200 font-semibold transition-colors cursor-pointer flex items-center gap-1 text-[11px]"
                  title="Đăng xuất"
                >
                  <LogOut size={11} />
                  <span>Thoát</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Header navigation */}
      <nav
        className={`w-full transition-all duration-200 ${
          isScrolled || isMobileMenuOpen
            ? 'fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md shadow-sm py-3 border-b border-slate-200/80'
            : 'relative bg-white/95 backdrop-blur-md py-3.5 border-b border-slate-200/80'
        }`}
      >
        <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 flex justify-between items-center gap-2 sm:gap-4">
          {/* Logo Brand area */}
          <div
            onClick={() => handleNavClick('trang-chu')}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none group min-w-0 shrink"
            id="header-logo-brand"
          >
            <div className="p-2 sm:p-2.5 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-xl text-white shadow-sm shadow-teal-900/10 transition-transform duration-300 group-hover:scale-105 shrink-0">
              <HeartPulse size={20} className="sm:w-[22px] sm:h-[22px]" />
            </div>
            <div className="flex flex-col text-left min-w-0">
              <span className="text-slate-900 font-extrabold text-[12.5px] sm:text-sm md:text-base tracking-tight uppercase leading-none font-sans truncate">
                Bệnh Viện Đa Khoa
              </span>
              <span className="text-teal-700 font-bold text-[10.5px] sm:text-xs tracking-wide uppercase mt-1 font-sans leading-none truncate">
                Thủy Nguyên Hải Phòng
              </span>
            </div>
          </div>

          {/* Desktop Navigation Link items */}
          <div className="hidden lg:flex items-center gap-1.5 select-none">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`px-3.5 py-2 text-[13.5px] font-semibold transition-colors duration-200 cursor-pointer whitespace-nowrap min-h-[40px] border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-t-md ${
                    isActive
                      ? 'text-teal-700 font-bold border-teal-600'
                      : 'text-slate-600 hover:text-teal-700 border-transparent hover:border-teal-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Login / Member Portal CTA Button */}
          <div className="hidden sm:flex items-center gap-2.5 select-none shrink-0">
            <button
              id="header-login-portal"
              type="button"
              onClick={() => handleNavClick('member-portal')}
              className={`px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer flex items-center gap-2 min-h-[40px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 ${
                activeSection === 'member-portal'
                  ? 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm'
                  : 'bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white shadow-sm shadow-teal-900/15 hover:shadow-md'
              }`}
            >
              {currentUser ? <LayoutDashboard size={15} /> : <LogIn size={15} />}
              <span>{currentUser ? 'Cổng Nghiệp Vụ' : 'Đăng Nhập'}</span>
            </button>

            {/* Logout shortcut on medium screens */}
            {currentUser && (
              <button
                type="button"
                onClick={handleClickLogout}
                className="lg:hidden p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut size={20} />
              </button>
            )}

            {/* Hamburger for small/medium screen sizes */}
            <button
              id="mobile-menu-toggle"
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden p-2 text-slate-600 hover:text-teal-700 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>

          {/* Mobile compact controls (< sm) */}
          <div className="sm:hidden flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('member-portal')}
              className={`px-2.5 py-2 rounded-xl text-[11px] font-bold cursor-pointer flex items-center gap-1 min-h-[38px] text-white whitespace-nowrap ${
                activeSection === 'member-portal'
                  ? 'bg-slate-900'
                  : 'bg-gradient-to-r from-teal-600 to-emerald-600'
              }`}
            >
              {currentUser ? <LayoutDashboard size={13} /> : <LogIn size={13} />}
              <span>{currentUser ? 'Cổng' : 'Đăng nhập'}</span>
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={handleClickLogout}
                className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer min-w-[36px] min-h-[38px] flex items-center justify-center"
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut size={18} />
              </button>
            )}
            <button
              id="mobile-menu-toggle-sm"
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Mở menu điều hướng"
              className="p-2 text-slate-600 hover:text-teal-700 hover:bg-slate-100 rounded-lg cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
            >
              {isMobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer Panel (kept inside <nav> so it stays fixed with the bar on scroll) */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              id="mobile-nav-panel"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden bg-white border-t border-b border-slate-200 shadow-xl overflow-y-auto max-h-[calc(100vh-70px)] absolute w-full top-full left-0 z-50"
            >
              <div className="p-4 flex flex-col gap-1">
                <div className="p-3 mb-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-700 font-medium md:hidden text-left">
                  <span className="block font-semibold text-teal-800">
                    Hotline Cấp cứu 24/7: {hospitalContact?.emergency || '0225 3859 135'}
                  </span>
                  <span className="block mt-0.5 text-slate-500">
                    Tài khoản: {currentUser?.fullName || 'Chưa đăng nhập'}
                  </span>
                </div>

                {navItems.map((item) => (
                  <button
                    key={item.id}
                    id={`nav-mobile-${item.id}`}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-left text-sm font-semibold transition-colors cursor-pointer ${
                      activeSection === item.id
                        ? 'text-teal-700 bg-teal-50/90 font-bold'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-teal-700'
                    }`}
                  >
                    <span>{item.label}</span>
                    {activeSection === item.id && (
                      <span className="text-[11px] font-bold text-teal-600">Đang xem</span>
                    )}
                  </button>
                ))}

                <div className="mt-2 pt-3 border-t border-slate-100 flex flex-col gap-2">
                  <button
                    id="mobile-nav-login-btn"
                    type="button"
                    onClick={() => handleNavClick('member-portal')}
                    className="w-full text-center bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white py-2.5 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                  >
                    {currentUser ? 'Mở Cổng Nghiệp Vụ' : 'Đăng Nhập Tài Khoản'}
                  </button>
                  <button
                    id="mobile-nav-booking-btn"
                    type="button"
                    onClick={() => handleNavClick('dat-lich')}
                    className="w-full text-center bg-slate-100 hover:bg-slate-200 text-slate-800 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Đăng Ký Lịch Khám Ngay
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={() => {
          setIsLoginModalOpen(false);
          onNavigate('member-portal');
          setIsMobileMenuOpen(false);
        }}
      />

      {/* Spacer when nav is fixed to prevent page jump across all screen sizes */}
      {(isScrolled || isMobileMenuOpen) && <div className="h-[68px]" />}
    </header>
  );
}
