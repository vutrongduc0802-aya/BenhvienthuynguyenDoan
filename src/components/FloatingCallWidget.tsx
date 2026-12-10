/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Phone, PhoneCall, Mail, MapPin, Clock, X, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';

interface FloatingCallWidgetProps {
  compactMode?: boolean;
}

export default function FloatingCallWidget({ compactMode = false }: FloatingCallWidgetProps) {
  const { hospitalContact } = useApp();
  const [isOpen, setIsOpen] = useState(false);

  const hotline = hospitalContact?.hotline || '1900 9095';
  const emergency = hospitalContact?.emergency || '0225 3859 135';
  const email = hospitalContact?.email || 'bvdkthuynguyen@gmail.com';
  const address =
    hospitalContact?.address ||
    'Thôn Bạch Đằng, Xã Thủy Sơn, Huyện Thủy Nguyên, Thành phố Hải Phòng';

  const cleanTel = (phone: string) => phone.replace(/[^0-9+]/g, '');

  useEffect(() => {
    const handleOpenContact = () => setIsOpen(true);
    window.addEventListener('open-contact-widget', handleOpenContact);
    return () => window.removeEventListener('open-contact-widget', handleOpenContact);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <div
      className={`fixed ${
        compactMode ? 'bottom-[68px] right-4' : 'bottom-[78px] right-5'
      } z-40 flex flex-col items-end`}
    >
      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="floating-contact-card"
            aria-label="Thông tin liên hệ và đường dây nóng Bệnh viện Đa khoa Thủy Nguyên"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[340px] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-left"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-emerald-700 to-teal-700 text-white px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/15 rounded-xl shrink-0">
                  <PhoneCall size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-tight">Liên Hệ Bệnh Viện</h3>
                  <p className="text-[11px] text-teal-100">Hỗ trợ &amp; Cấp cứu trực tuyến</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Đóng thông tin liên hệ"
                className="p-1.5 rounded-lg text-teal-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 space-y-3">
              {/* Emergency 24/7 Info */}
              <a
                href={`tel:${cleanTel(emergency)}`}
                className="flex items-center gap-3 p-3 rounded-xl bg-red-50 hover:bg-red-100/80 border border-red-200 transition-colors"
              >
                <div className="p-2 bg-red-600 text-white rounded-lg shrink-0">
                  <ShieldAlert size={16} />
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] font-bold text-red-700 uppercase tracking-wide">
                    Cấp cứu 24/7
                  </span>
                  <strong className="block text-sm font-extrabold text-red-900 font-mono">
                    {emergency}
                  </strong>
                </div>
              </a>

              {/* Hotline CSKH Info */}
              <a
                href={`tel:${cleanTel(hotline)}`}
                className="flex items-center gap-3 p-3 rounded-xl bg-teal-50/70 hover:bg-teal-100/70 border border-teal-200 transition-colors"
              >
                <div className="p-2 bg-teal-600 text-white rounded-lg shrink-0">
                  <Phone size={16} />
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] font-bold text-teal-700 uppercase tracking-wide">
                    Tổng đài CSKH
                  </span>
                  <strong className="block text-sm font-extrabold text-teal-950 font-mono">
                    {hotline}
                  </strong>
                </div>
              </a>

              {/* Additional Details */}
              <div className="pt-2 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                <a
                  href={`mailto:${email}`}
                  className="flex items-center gap-2 hover:text-teal-700 transition-colors"
                >
                  <Mail size={14} className="text-teal-600 shrink-0" />
                  <span className="truncate">{email}</span>
                </a>
                <div className="flex items-start gap-2">
                  <Clock size={14} className="text-teal-600 shrink-0 mt-0.5" />
                  <span>Hành chính: Thứ 2 - Thứ 6 (07:00 - 17:00)</span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin size={14} className="text-teal-600 shrink-0 mt-0.5" />
                  <span className="leading-snug">{address}</span>
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Call / Contact Icon Button above AI Chatbox */}
      <button
        id="floating-call-btn"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Đóng thông tin liên hệ' : 'Liên hệ và gọi tổng đài bệnh viện'}
        title={`Liên hệ · ${hotline}`}
        className={`${
          compactMode && !isOpen
            ? 'w-11 h-11 rounded-full justify-center p-0'
            : 'h-12 px-3.5 rounded-2xl'
        } bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-900/20 border border-emerald-500/30 flex items-center gap-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-150 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2`}
      >
        {isOpen ? (
          <>
            <X size={20} />
            <span className="hidden sm:inline">Đóng liên hệ</span>
          </>
        ) : (
          <>
            <PhoneCall size={compactMode ? 18 : 20} />
            {!compactMode && <span className="hidden sm:inline">Liên hệ · {hotline}</span>}
          </>
        )}
      </button>
    </div>
  );
}
