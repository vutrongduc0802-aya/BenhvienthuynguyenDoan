/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Stethoscope,
  Activity,
  Heart,
  Scissors,
  Baby,
  Smile,
  Scan,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  X,
  Search,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Department } from '../types';

export default function Departments() {
  const { departments, siteContent } = useApp();
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isViewingAll, setIsViewingAll] = useState(false);

  const getIconComponent = (iconName: string) => {
    switch (iconName) {
      case 'Stethoscope':
        return <Stethoscope className="text-teal-600" size={24} />;
      case 'Activity':
        return <Activity className="text-red-500" size={24} />;
      case 'Heart':
        return <Heart className="text-rose-500" size={24} />;
      case 'Scissors':
        return <Scissors className="text-cyan-600" size={24} />;
      case 'Baby':
        return <Baby className="text-purple-500" size={24} />;
      case 'Smile':
        return <Smile className="text-amber-500" size={24} />;
      case 'Scan':
        return <Scan className="text-indigo-600" size={24} />;
      case 'Sparkles':
        return <Sparkles className="text-emerald-500" size={24} />;
      default:
        return <Stethoscope className="text-teal-600" size={24} />;
    }
  };

  // Filter departments based on search query
  const filtered = departments.filter((dept) =>
    dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    dept.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Default only 4 departments shown
  const displayedDepts = isViewingAll ? filtered : filtered.slice(0, 4);

  return (
    <section id="khoa-phong" className="py-20 bg-white">
      <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Section Heading info */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
          <span className="text-xs font-bold text-teal-700 uppercase tracking-widest block">
            {siteContent.intro.deptSectionEyebrow}
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {siteContent.intro.deptSectionTitle}
          </h2>
          <p className="text-xs md:text-sm text-slate-500 leading-relaxed">
            {siteContent.intro.deptSectionDescription}
          </p>
        </div>

        {/* Viewing mode indicator / Breadcrumb */}
        {isViewingAll && (
          <div className="flex justify-between items-center mb-6 bg-slate-50 p-4.5 rounded-2xl border border-gray-200 shadow-sm flex-wrap gap-3 text-left">
            <div>
              <h3 className="text-xs md:text-sm font-extrabold text-teal-700 uppercase tracking-wider flex items-center gap-1.5">
                <span>Trang Khoa Phòng Chuyên Môn</span>
                <span className="bg-teal-100 text-teal-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Tổng số: {filtered.length} khoa phòng
                </span>
              </h3>
              <p className="text-[11px] text-gray-400 mt-1">Đang hiển thị toàn bộ danh sách khoa phòng điều trị cao cấp</p>
            </div>
            <button
              id="back-to-home-depts-btn"
              onClick={() => setIsViewingAll(false)}
              className="px-4 py-2 border border-teal-200 hover:bg-teal-50/40 text-teal-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>Thu gọn danh sách</span>
            </button>
          </div>
        )}

        {/* Search Input Box */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4.5 mb-8 shadow-sm max-w-md mx-auto relative flex items-center">
          <span className="absolute left-7.5 text-gray-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            id="dept-search-input"
            placeholder="Tìm kiếm khoa phòng nhanh..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 focus:border-teal-500 rounded-xl text-xs transition-colors"
          />
        </div>

        {/* Departments Grid layout */}
        {displayedDepts.length === 0 ? (
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-12 text-center max-w-md mx-auto space-y-3 shadow-sm">
            <p className="text-sm font-bold text-gray-600">Không tìm thấy khoa phòng phù hợp</p>
            <p className="text-xs text-gray-400 leading-relaxed">
              Vui lòng thử tìm kiếm lại với cụm từ khóa hoặc tên khoa phòng viết tắt khác.
            </p>
            <button
              onClick={() => setSearchTerm('')}
              className="px-4 py-1.5 bg-teal-50 text-teal-700 text-[11px] font-bold rounded-lg hover:bg-teal-100/60 transition-all cursor-pointer"
            >
              Xóa ô tìm kiếm
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayedDepts.map((dept) => (
              <div
                key={dept.id}
                id={`dept-card-${dept.id}`}
                onClick={() => setSelectedDept(dept)}
                className="p-6 bg-white border border-gray-200 rounded-2xl transition-all duration-300 hover:shadow-lg hover:border-teal-200 group cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="p-3 bg-gray-50 group-hover:bg-teal-50 rounded-xl w-fit mb-5 transition-colors duration-300">
                    {getIconComponent(dept.icon)}
                  </div>
                  <h3 className="text-base font-bold text-gray-800 mb-2 group-hover:text-teal-700 transition-colors text-left">
                    {dept.name}
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed mb-4 line-clamp-3 text-left">
                    {dept.description}
                  </p>
                </div>
                <button
                  id={`dept-card-btn-${dept.id}`}
                  className="text-xs font-bold text-teal-600 group-hover:text-teal-700 flex items-center gap-1.5 transition-all w-fit mt-2 cursor-pointer"
                >
                  <span>Xem Chi Tiết</span>
                  <ChevronRight size={14} className="transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* View all departments toggle */}
        {!isViewingAll && filtered.length > 4 && (
          <div className="text-center mt-12">
            <button
              id="view-all-depts-btn"
              onClick={() => setIsViewingAll(true)}
              className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-md hover:shadow-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Xem Tất Cả Khoa Phòng</span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}

        {/* Dynamic Detail Modal for Selected Department */}
        <AnimatePresence>
          {selectedDept && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
              <motion.div
                id="dept-detail-modal"
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                transition={{ duration: 0.25, type: 'spring', damping: 30 }}
                className="bg-white rounded-3xl overflow-hidden max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl relative"
              >
                {/* Close Button top-right */}
                <button
                  id="modal-close-btn"
                  onClick={() => setSelectedDept(null)}
                  className="absolute top-4 right-4 z-40 p-2 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>

                {/* Banner Area */}
                <div className="relative h-48 md:h-64 shrink-0">
                  <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url(${selectedDept.imageUrl})` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                  <div className="absolute bottom-6 left-6 text-white text-left">
                    <span className="px-2.5 py-1 bg-teal-500 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2.5 inline-block">
                      Dịch Vụ Y Khoa
                    </span>
                    <h3 className="text-xl md:text-2xl font-extrabold tracking-tight">
                      {selectedDept.name}
                    </h3>
                  </div>
                </div>

                {/* Scrollable details */}
                <div className="p-6 md:p-8 overflow-y-auto space-y-6 text-left">
                  <div>
                    <h4 className="text-xs font-bold text-teal-600 uppercase tracking-wider mb-2">Giới thiệu chung</h4>
                    <p className="text-xs md:text-sm text-gray-600 leading-relaxed">
                      {selectedDept.description}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-teal-600 uppercase tracking-wider mb-3">Thế mạnh điều trị nổi bật</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {selectedDept.highlights.map((highlight, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-gray-700 leading-relaxed bg-teal-50/30 p-2.5 rounded-xl border border-teal-50/50">
                          <ShieldCheck size={16} className="text-teal-600 shrink-0 mt-0.5" />
                          <span>{highlight}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex justify-end">
                    <button
                      id="modal-close-footer"
                      onClick={() => setSelectedDept(null)}
                      className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      Đóng Lại
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
