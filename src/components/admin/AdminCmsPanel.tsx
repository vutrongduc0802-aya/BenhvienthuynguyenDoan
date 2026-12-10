/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Home,
  Info,
  Award,
  LayoutTemplate,
  FileText,
} from 'lucide-react';
import { DEFAULT_SITE_CONTENT, useApp } from '../../context/AppContext';
import { FooterContentConfig, HospitalContact, SiteContentConfig } from '../../types';
import ImageUploadField from '../ImageUploadField';

interface AdminCmsPanelProps {
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onConfirm: (title: string, message: string, onConfirm: () => void) => void;
}

export default function AdminCmsPanel({ onNotify, onConfirm }: AdminCmsPanelProps) {
  const { siteContent, updateSiteContent, hospitalContact, updateHospitalContact } = useApp();

  const [cmsSubTab, setCmsSubTab] = useState<'home' | 'intro' | 'footer'>('home');
  const [draft, setDraft] = useState<SiteContentConfig>({
    ...siteContent,
    footer: siteContent.footer || DEFAULT_SITE_CONTENT.footer!,
  });
  const [contactDraft, setContactDraft] = useState<HospitalContact>(hospitalContact);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setDraft({
      ...siteContent,
      footer: siteContent.footer || DEFAULT_SITE_CONTENT.footer!,
    });
  }, [siteContent]);

  useEffect(() => {
    setContactDraft(hospitalContact);
  }, [hospitalContact]);

  const footerDraft: FooterContentConfig = draft.footer || DEFAULT_SITE_CONTENT.footer!;
  const updateFooterDraft = (patch: Partial<FooterContentConfig>) => {
    setDraft((prev) => ({
      ...prev,
      footer: {
        ...(prev.footer || DEFAULT_SITE_CONTENT.footer!),
        ...patch,
      },
    }));
  };

  const handleSaveAll = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    onConfirm(
      'Xác nhận lưu nội dung trang',
      'Bạn có chắc chắn muốn lưu và đồng bộ toàn bộ thay đổi trên Trang Chủ, Trang Giới Thiệu & Cuối Trang lên hệ thống công khai không?',
      async () => {
        setIsSaving(true);
        try {
          await updateSiteContent({
            ...draft,
            footer: draft.footer || DEFAULT_SITE_CONTENT.footer!,
          });
          await updateHospitalContact(contactDraft);
          onNotify(
            'Đã lưu và đồng bộ toàn bộ nội dung Trang Chủ, Trang Giới Thiệu & Cuối Trang lên hệ thống!',
            'success'
          );
        } catch (err) {
          console.error(err);
          onNotify('Không thể lưu nội dung trang. Vui lòng thử lại.', 'error');
        } finally {
          setIsSaving(false);
        }
      }
    );
  };

  const handleResetDefaults = () => {
    onConfirm(
      'Khôi phục nội dung mặc định',
      'Thao tác này sẽ đặt lại toàn bộ chữ, slide ảnh, chỉ số, thẻ giới thiệu và bố cục Cuối Trang về phiên bản chuẩn ban đầu. Bạn chắc chắn muốn tiếp tục?',
      async () => {
        setDraft(DEFAULT_SITE_CONTENT);
        await updateSiteContent(DEFAULT_SITE_CONTENT);
        onNotify('Đã khôi phục nội dung mặc định thành công.', 'info');
      }
    );
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-6 animate-fadeIn">
      {/* Top Action Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-teal-50 text-teal-700 rounded-xl shrink-0">
            <LayoutTemplate size={20} />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Quản Lý Nội Dung Trang Chủ, Giới Thiệu &amp; Cuối Trang
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chỉnh sửa trực tiếp tất cả các mục, tiêu đề, hình ảnh, thông số và thông tin chân trang hiển thị công khai trên toàn website.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setCmsSubTab('home')}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                cmsSubTab === 'home'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Home size={14} />
              <span>Trang Chủ ({draft.home.heroSlides.length} slide)</span>
            </button>
            <button
              type="button"
              onClick={() => setCmsSubTab('intro')}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                cmsSubTab === 'intro'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Info size={14} />
              <span>Trang Giới Thiệu</span>
            </button>
            <button
              type="button"
              onClick={() => setCmsSubTab('footer')}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                cmsSubTab === 'footer'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText size={14} />
              <span>Cuối Trang (Footer)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 min-h-[40px]"
          >
            <RotateCcw size={14} />
            <span>Mặc định</span>
          </button>

          <button
            id="cms-save-all-btn"
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 min-h-[40px]"
          >
            <Save size={15} />
            <span>{isSaving ? 'Đang lưu...' : 'Lưu Tất Cả Thay Đổi'}</span>
          </button>
        </div>
      </div>

      {/* SUBTAB 1: TRANG CHỦ */}
      {cmsSubTab === 'home' && (
        <div className="space-y-6">
          {/* 1. Hero Slides */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">
                  1. Banner Slideshow Đầu Trang Chủ ({draft.home.heroSlides.length} slide)
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Quản lý các slide trình chiếu đầu trang chủ: tiêu đề, mô tả, ảnh nền và các nút điều hướng.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onConfirm(
                    'Xác nhận thêm slide mới',
                    'Bạn có muốn thêm một slide banner mới vào Trang Chủ không?',
                    () =>
                      setDraft((prev) => ({
                        ...prev,
                        home: {
                          ...prev.home,
                          heroSlides: [
                            ...prev.home.heroSlides,
                            {
                              id: `slide-${Date.now()}`,
                              title: 'Tiêu Đề Slide Mới',
                              subtitle: 'BỆNH VIỆN ĐA KHOA THỦY NGUYÊN',
                              description:
                                'Mô tả ngắn gọn về dịch vụ nổi bật hoặc chiến dịch chăm sóc sức khỏe mới.',
                              image:
                                'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=1200',
                              tag: 'Tin Nổi Bật',
                              ctaText: 'Đăng Ký Khám Bệnh',
                              ctaTarget: 'dat-lich',
                              secondaryText: 'Tìm Hiểu Thêm',
                              secondaryTarget: 'gioi-thieu',
                            },
                          ],
                        },
                      }))
                  )
                }
                className="px-4 py-2 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start"
              >
                <Plus size={14} />
                <span>Thêm Slide Mới</span>
              </button>
            </div>

            <div className="space-y-5">
              {draft.home.heroSlides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className="p-5 border border-slate-200 rounded-2xl bg-slate-50/50 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <span className="text-xs font-extrabold text-teal-800 uppercase tracking-wider">
                      Slide #{idx + 1} · {slide.tag || 'Chưa đặt nhãn'}
                    </span>
                    {draft.home.heroSlides.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onConfirm(
                            'Xác nhận xóa slide',
                            `Bạn có chắc chắn muốn xóa Slide #${idx + 1} ("${slide.title}") không?`,
                            () =>
                              setDraft((prev) => ({
                                ...prev,
                                home: {
                                  ...prev.home,
                                  heroSlides: prev.home.heroSlides.filter((_, i) => i !== idx),
                                },
                              }))
                          )
                        }
                        className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={12} />
                        <span>Xóa slide</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-4 space-y-2">
                      <ImageUploadField
                        label="Hình ảnh nền Slide"
                        value={slide.image}
                        onChange={(nextUrl) => {
                          const next = [...draft.home.heroSlides];
                          next[idx] = { ...slide, image: nextUrl };
                          setDraft({ ...draft, home: { ...draft.home, heroSlides: next } });
                        }}
                        previewAspect="video"
                        maxDimension={1280}
                        maxBytes={110 * 1024}
                        placeholder="https://images.unsplash.com/..."
                      />
                    </div>

                    <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-700 block">Nhãn trên (Tag)</label>
                        <input
                          type="text"
                          value={slide.tag}
                          onChange={(e) => {
                            const next = [...draft.home.heroSlides];
                            next[idx] = { ...slide, tag: e.target.value };
                            setDraft({ ...draft, home: { ...draft.home, heroSlides: next } });
                          }}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-700 block">Dòng phụ đề (Subtitle)</label>
                        <input
                          type="text"
                          value={slide.subtitle}
                          onChange={(e) => {
                            const next = [...draft.home.heroSlides];
                            next[idx] = { ...slide, subtitle: e.target.value };
                            setDraft({ ...draft, home: { ...draft.home, heroSlides: next } });
                          }}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="font-bold text-slate-700 block">Tiêu đề chính Slide</label>
                        <input
                          type="text"
                          value={slide.title}
                          onChange={(e) => {
                            const next = [...draft.home.heroSlides];
                            next[idx] = { ...slide, title: e.target.value };
                            setDraft({ ...draft, home: { ...draft.home, heroSlides: next } });
                          }}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-bold"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="font-bold text-slate-700 block">Đoạn mô tả Slide</label>
                        <textarea
                          rows={2}
                          value={slide.description}
                          onChange={(e) => {
                            const next = [...draft.home.heroSlides];
                            next[idx] = { ...slide, description: e.target.value };
                            setDraft({ ...draft, home: { ...draft.home, heroSlides: next } });
                          }}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-slate-700 block">Nút chính (Tên &amp; Đích)</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={slide.ctaText}
                            onChange={(e) => {
                              const next = [...draft.home.heroSlides];
                              next[idx] = { ...slide, ctaText: e.target.value };
                              setDraft({ ...draft, home: { ...draft.home, heroSlides: next } });
                            }}
                            className="flex-1 px-3 py-2 border border-slate-200 rounded-xl bg-white"
                          />
                          <select
                            value={slide.ctaTarget}
                            onChange={(e) => {
                              const next = [...draft.home.heroSlides];
                              next[idx] = { ...slide, ctaTarget: e.target.value };
                              setDraft({ ...draft, home: { ...draft.home, heroSlides: next } });
                            }}
                            className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                          >
                            <option value="dat-lich">Đặt lịch</option>
                            <option value="gioi-thieu">Giới thiệu</option>
                            <option value="khoa-phong">Khoa phòng</option>
                            <option value="bac-si">Bác sĩ</option>
                            <option value="tra-cuu">Tra cứu lịch hẹn</option>
                            <option value="tin-tuc">Tin tức</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-slate-700 block">Nút phụ (Tên &amp; Đích)</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={slide.secondaryText}
                            onChange={(e) => {
                              const next = [...draft.home.heroSlides];
                              next[idx] = { ...slide, secondaryText: e.target.value };
                              setDraft({ ...draft, home: { ...draft.home, heroSlides: next } });
                            }}
                            className="flex-1 px-3 py-2 border border-slate-200 rounded-xl bg-white"
                          />
                          <select
                            value={slide.secondaryTarget}
                            onChange={(e) => {
                              const next = [...draft.home.heroSlides];
                              next[idx] = { ...slide, secondaryTarget: e.target.value };
                              setDraft({ ...draft, home: { ...draft.home, heroSlides: next } });
                            }}
                            className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                          >
                            <option value="bac-si">Bác sĩ</option>
                            <option value="khoa-phong">Khoa phòng</option>
                            <option value="gioi-thieu">Giới thiệu</option>
                            <option value="dat-lich">Đặt lịch</option>
                            <option value="tra-cuu">Tra cứu lịch hẹn</option>
                            <option value="tin-tuc">Tin tức</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Home Trust Stats Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">
                  2. Thanh Số Liệu Tin Cậy Dưới Banner ({draft.home.trustStats.length} mục)
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dải 4 chỉ số nổi bật ngay bên dưới banner Trang Chủ.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onConfirm(
                    'Xác nhận thêm chỉ số tin cậy',
                    'Bạn có muốn thêm một ô chỉ số tin cậy mới vào thanh số liệu Trang Chủ không?',
                    () =>
                      setDraft((prev) => ({
                        ...prev,
                        home: {
                          ...prev.home,
                          trustStats: [
                            ...prev.home.trustStats,
                            { id: `ts-${Date.now()}`, number: '100%', label: 'Chỉ số mới' },
                          ],
                        },
                      }))
                  )
                }
                className="px-3 py-1.5 bg-teal-50 text-teal-800 border border-teal-200 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} />
                <span>Thêm chỉ số</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {draft.home.trustStats.map((stat, idx) => (
                <div key={stat.id || idx} className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-500">Chỉ số #{idx + 1}</span>
                    {draft.home.trustStats.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onConfirm(
                            'Xác nhận xóa chỉ số',
                            `Bạn có chắc chắn muốn xóa chỉ số "${stat.number} - ${stat.label}" không?`,
                            () =>
                              setDraft((prev) => ({
                                ...prev,
                                home: {
                                  ...prev.home,
                                  trustStats: prev.home.trustStats.filter((_, i) => i !== idx),
                                },
                              }))
                          )
                        }
                        className="text-rose-500 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="Số liệu (VD: 550+)"
                    value={stat.number}
                    onChange={(e) => {
                      const next = [...draft.home.trustStats];
                      next[idx] = { ...stat, number: e.target.value };
                      setDraft({ ...draft, home: { ...draft.home, trustStats: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono font-bold text-sm text-teal-700"
                  />
                  <input
                    type="text"
                    placeholder="Nhãn mô tả"
                    value={stat.label}
                    onChange={(e) => {
                      const next = [...draft.home.trustStats];
                      next[idx] = { ...stat, label: e.target.value };
                      setDraft({ ...draft, home: { ...draft.home, trustStats: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 3. Home Quick Access Section */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h4 className="text-sm font-extrabold text-slate-900">
                3. Khối Truy Cập Nhanh Các Chuyên Mục (Trang Chủ)
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Tùy chỉnh tiêu đề mục và nội dung 4 thẻ truy cập nhanh các trang con.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Nhãn tiêu đề (Eyebrow)</label>
                <input
                  type="text"
                  value={draft.home.quickAccessEyebrow}
                  onChange={(e) =>
                    setDraft({ ...draft, home: { ...draft.home, quickAccessEyebrow: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tiêu đề chính khối Truy Cập Nhanh</label>
                <input
                  type="text"
                  value={draft.home.quickAccessTitle}
                  onChange={(e) =>
                    setDraft({ ...draft, home: { ...draft.home, quickAccessTitle: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="font-bold text-slate-700 block">Mô tả đoạn giới thiệu</label>
                <textarea
                  rows={2}
                  value={draft.home.quickAccessDescription}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      home: { ...draft.home, quickAccessDescription: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {draft.home.quickPages.map((card, idx) => (
                <div key={card.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-teal-700">
                      Thẻ #{card.step} (Trang đích: {card.id})
                    </span>
                    <input
                      type="text"
                      value={card.step}
                      onChange={(e) => {
                        const next = [...draft.home.quickPages];
                        next[idx] = { ...card, step: e.target.value };
                        setDraft({ ...draft, home: { ...draft.home, quickPages: next } });
                      }}
                      className="w-16 px-2 py-1 border border-slate-200 rounded-lg bg-white text-center font-mono font-bold"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Tiêu đề thẻ"
                    value={card.title}
                    onChange={(e) => {
                      const next = [...draft.home.quickPages];
                      next[idx] = { ...card, title: e.target.value };
                      setDraft({ ...draft, home: { ...draft.home, quickPages: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-bold"
                  />
                  <textarea
                    rows={2}
                    placeholder="Mô tả thẻ"
                    value={card.desc}
                    onChange={(e) => {
                      const next = [...draft.home.quickPages];
                      next[idx] = { ...card, desc: e.target.value };
                      setDraft({ ...draft, home: { ...draft.home, quickPages: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Chữ nút hành động (CTA)"
                    value={card.cta}
                    onChange={(e) => {
                      const next = [...draft.home.quickPages];
                      next[idx] = { ...card, cta: e.target.value };
                      setDraft({ ...draft, home: { ...draft.home, quickPages: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold text-teal-700"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: TRANG GIỚI THIỆU */}
      {cmsSubTab === 'intro' && (
        <div className="space-y-6">
          {/* 1. Intro Page Top Banner */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
            <h4 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              1. Banner Đầu Trang Giới Thiệu
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Dòng chữ trên tiêu đề (Eyebrow)</label>
                <input
                  type="text"
                  value={draft.intro.bannerEyebrow}
                  onChange={(e) =>
                    setDraft({ ...draft, intro: { ...draft.intro, bannerEyebrow: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tiêu đề chính trang Giới Thiệu</label>
                <input
                  type="text"
                  value={draft.intro.bannerTitle}
                  onChange={(e) =>
                    setDraft({ ...draft, intro: { ...draft.intro, bannerTitle: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="font-bold text-slate-700 block">Mô tả banner Giới Thiệu</label>
                <textarea
                  rows={2}
                  value={draft.intro.bannerDescription}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      intro: { ...draft.intro, bannerDescription: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* 2. Support Cards */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-extrabold text-slate-900">
                2. Các Thẻ Dịch Vụ Điểm Nhấn ({draft.intro.supportCards.length} thẻ)
              </h4>
              <button
                type="button"
                onClick={() =>
                  onConfirm(
                    'Xác nhận thêm thẻ dịch vụ',
                    'Bạn có muốn thêm một thẻ dịch vụ điểm nhấn mới vào Trang Giới Thiệu không?',
                    () =>
                      setDraft((prev) => ({
                        ...prev,
                        intro: {
                          ...prev.intro,
                          supportCards: [
                            ...prev.intro.supportCards,
                            {
                              id: `sc-${Date.now()}`,
                              title: 'Dịch Vụ Hỗ Trợ Mới',
                              desc: 'Mô tả chi tiết dịch vụ y tế dành cho bệnh nhân.',
                              badge: 'Liên hệ ngay',
                              iconKey: 'shield',
                            },
                          ],
                        },
                      }))
                  )
                }
                className="px-3 py-1.5 bg-teal-50 text-teal-800 border border-teal-200 rounded-xl font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} />
                <span>Thêm thẻ dịch vụ</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {draft.intro.supportCards.map((card, idx) => (
                <div key={card.id || idx} className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-teal-700">Thẻ #{idx + 1}</span>
                    {draft.intro.supportCards.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onConfirm(
                            'Xác nhận xóa thẻ dịch vụ',
                            `Bạn có chắc chắn muốn xóa thẻ "${card.title}" không?`,
                            () =>
                              setDraft((prev) => ({
                                ...prev,
                                intro: {
                                  ...prev.intro,
                                  supportCards: prev.intro.supportCards.filter((_, i) => i !== idx),
                                },
                              }))
                          )
                        }
                        className="text-rose-500 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <select
                    value={card.iconKey}
                    onChange={(e) => {
                      const next = [...draft.intro.supportCards];
                      next[idx] = { ...card, iconKey: e.target.value as 'clock' | 'shield' | 'sparkles' };
                      setDraft({ ...draft, intro: { ...draft.intro, supportCards: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="clock">Icon Đồng hồ (24/7)</option>
                    <option value="shield">Icon Khiên bảo vệ (BHYT)</option>
                    <option value="sparkles">Icon Dịch vụ nổi bật</option>
                  </select>
                  <input
                    type="text"
                    value={card.title}
                    onChange={(e) => {
                      const next = [...draft.intro.supportCards];
                      next[idx] = { ...card, title: e.target.value };
                      setDraft({ ...draft, intro: { ...draft.intro, supportCards: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-bold"
                  />
                  <textarea
                    rows={3}
                    value={card.desc}
                    onChange={(e) => {
                      const next = [...draft.intro.supportCards];
                      next[idx] = { ...card, desc: e.target.value };
                      setDraft({ ...draft, intro: { ...draft.intro, supportCards: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Dòng chú thích chân thẻ"
                    value={card.badge}
                    onChange={(e) => {
                      const next = [...draft.intro.supportCards];
                      next[idx] = { ...card, badge: e.target.value };
                      setDraft({ ...draft, intro: { ...draft.intro, supportCards: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-semibold text-teal-700"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 3. History & Awards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h4 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
                3. Khối Lịch Sử &amp; Sứ Mệnh
              </h4>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Nhãn mục (Eyebrow)</label>
                <input
                  type="text"
                  value={draft.intro.historyEyebrow}
                  onChange={(e) =>
                    setDraft({ ...draft, intro: { ...draft.intro, historyEyebrow: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tiêu đề Lịch sử &amp; Sứ mệnh</label>
                <input
                  type="text"
                  value={draft.intro.historyTitle}
                  onChange={(e) =>
                    setDraft({ ...draft, intro: { ...draft.intro, historyTitle: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Đoạn văn giới thiệu</label>
                <textarea
                  rows={4}
                  value={draft.intro.historyDescription}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      intro: { ...draft.intro, historyDescription: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Câu trích dẫn sứ mệnh</label>
                <textarea
                  rows={3}
                  value={draft.intro.historyQuote}
                  onChange={(e) =>
                    setDraft({ ...draft, intro: { ...draft.intro, historyQuote: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl italic"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Award size={16} className="text-teal-700" />
                  <span>4. Khối Cam Kết Y Đức &amp; Danh Hiệu</span>
                </h4>
                <button
                  type="button"
                  onClick={() =>
                    onConfirm(
                      'Xác nhận thêm danh hiệu',
                      'Bạn có muốn thêm một dòng danh hiệu / thành tựu mới không?',
                      () =>
                        setDraft((prev) => ({
                          ...prev,
                          intro: {
                            ...prev.intro,
                            awardsList: [...prev.intro.awardsList, 'Thành tựu mới của bệnh viện.'],
                          },
                        }))
                    )
                  }
                  className="px-3 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} />
                  <span>Thêm danh hiệu</span>
                </button>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Nhãn mục (Eyebrow)</label>
                <input
                  type="text"
                  value={draft.intro.awardsEyebrow}
                  onChange={(e) =>
                    setDraft({ ...draft, intro: { ...draft.intro, awardsEyebrow: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tiêu đề thẻ Danh hiệu</label>
                <input
                  type="text"
                  value={draft.intro.awardsTitle}
                  onChange={(e) =>
                    setDraft({ ...draft, intro: { ...draft.intro, awardsTitle: e.target.value } })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div className="space-y-2">
                <label className="font-bold text-slate-700 block">Danh sách các danh hiệu / thành tựu</label>
                {draft.intro.awardsList.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => {
                        const next = [...draft.intro.awardsList];
                        next[idx] = e.target.value;
                        setDraft({ ...draft, intro: { ...draft.intro, awardsList: next } });
                      }}
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-xl"
                    />
                    {draft.intro.awardsList.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onConfirm(
                            'Xác nhận xóa danh hiệu',
                            `Bạn có chắc chắn muốn xóa danh hiệu "${item}" không?`,
                            () =>
                              setDraft((prev) => ({
                                ...prev,
                                intro: {
                                  ...prev.intro,
                                  awardsList: prev.intro.awardsList.filter((_, i) => i !== idx),
                                },
                              }))
                          )
                        }
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 5. Intro Stat Counters */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-extrabold text-slate-900">
                5. Bảng Chỉ Số Thành Tựu ({draft.intro.statItems.length} chỉ số)
              </h4>
              <button
                type="button"
                onClick={() =>
                  onConfirm(
                    'Xác nhận thêm chỉ số thành tựu',
                    'Bạn có muốn thêm một chỉ số thành tựu mới vào Trang Giới Thiệu không?',
                    () =>
                      setDraft((prev) => ({
                        ...prev,
                        intro: {
                          ...prev.intro,
                          statItems: [
                            ...prev.intro.statItems,
                            { id: `si-${Date.now()}`, value: '99%', label: 'Chỉ số mới', sub: 'Mô tả ngắn' },
                          ],
                        },
                      }))
                  )
                }
                className="px-3 py-1.5 bg-teal-50 text-teal-800 border border-teal-200 rounded-xl font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} />
                <span>Thêm chỉ số</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {draft.intro.statItems.map((st, idx) => (
                <div key={st.id || idx} className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-500">Mục #{idx + 1}</span>
                    {draft.intro.statItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onConfirm(
                            'Xác nhận xóa chỉ số thành tựu',
                            `Bạn có chắc chắn muốn xóa chỉ số "${st.value} - ${st.label}" không?`,
                            () =>
                              setDraft((prev) => ({
                                ...prev,
                                intro: {
                                  ...prev.intro,
                                  statItems: prev.intro.statItems.filter((_, i) => i !== idx),
                                },
                              }))
                          )
                        }
                        className="text-rose-500 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="Giá trị (VD: 550+)"
                    value={st.value}
                    onChange={(e) => {
                      const next = [...draft.intro.statItems];
                      next[idx] = { ...st, value: e.target.value };
                      setDraft({ ...draft, intro: { ...draft.intro, statItems: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-mono font-bold text-teal-700"
                  />
                  <input
                    type="text"
                    placeholder="Tiêu đề"
                    value={st.label}
                    onChange={(e) => {
                      const next = [...draft.intro.statItems];
                      next[idx] = { ...st, label: e.target.value };
                      setDraft({ ...draft, intro: { ...draft.intro, statItems: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-bold"
                  />
                  <input
                    type="text"
                    placeholder="Chú thích phụ"
                    value={st.sub}
                    onChange={(e) => {
                      const next = [...draft.intro.statItems];
                      next[idx] = { ...st, sub: e.target.value };
                      setDraft({ ...draft, intro: { ...draft.intro, statItems: next } });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 6. Section Headings for Departments & Doctors inside Intro Page */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2.5">
                6A. Tiêu Đề Khối Chuyên Khoa (Trong Trang Giới Thiệu)
              </h4>
              <input
                type="text"
                placeholder="Nhãn trên"
                value={draft.intro.deptSectionEyebrow}
                onChange={(e) =>
                  setDraft({ ...draft, intro: { ...draft.intro, deptSectionEyebrow: e.target.value } })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
              <input
                type="text"
                placeholder="Tiêu đề khối khoa phòng"
                value={draft.intro.deptSectionTitle}
                onChange={(e) =>
                  setDraft({ ...draft, intro: { ...draft.intro, deptSectionTitle: e.target.value } })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
              />
              <textarea
                rows={3}
                placeholder="Mô tả khối khoa phòng"
                value={draft.intro.deptSectionDescription}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    intro: { ...draft.intro, deptSectionDescription: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2.5">
                6B. Tiêu Đề Khối Đội Ngũ Bác Sĩ (Trong Trang Giới Thiệu)
              </h4>
              <input
                type="text"
                placeholder="Nhãn trên"
                value={draft.intro.doctorSectionEyebrow}
                onChange={(e) =>
                  setDraft({ ...draft, intro: { ...draft.intro, doctorSectionEyebrow: e.target.value } })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
              <input
                type="text"
                placeholder="Tiêu đề khối bác sĩ"
                value={draft.intro.doctorSectionTitle}
                onChange={(e) =>
                  setDraft({ ...draft, intro: { ...draft.intro, doctorSectionTitle: e.target.value } })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
              />
              <textarea
                rows={3}
                placeholder="Mô tả khối bác sĩ"
                value={draft.intro.doctorSectionDescription}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    intro: { ...draft.intro, doctorSectionDescription: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: CUỐI TRANG (FOOTER) */}
      {cmsSubTab === 'footer' && (
        <div className="space-y-6 text-xs">
          {/* 1. Brand & Rank Badge */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h4 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              1. Thương Hiệu, Mô Tả &amp; Huy Hiệu Cuối Trang
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tên dòng chính (Logo Footer)</label>
                <input
                  type="text"
                  value={footerDraft.brandTitle}
                  onChange={(e) => updateFooterDraft({ brandTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tên dòng phụ (Logo Footer)</label>
                <input
                  type="text"
                  value={footerDraft.brandSubtitle}
                  onChange={(e) => updateFooterDraft({ brandSubtitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold text-teal-700"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="font-bold text-slate-700 block">Đoạn mô tả giới thiệu cuối trang</label>
                <textarea
                  rows={3}
                  value={footerDraft.description}
                  onChange={(e) => updateFooterDraft({ description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tiêu đề huy hiệu xếp hạng</label>
                <input
                  type="text"
                  value={footerDraft.rankTitle}
                  onChange={(e) => updateFooterDraft({ rankTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Cơ quan chủ quản (dòng dưới huy hiệu)</label>
                <input
                  type="text"
                  value={footerDraft.rankSubtitle}
                  onChange={(e) => updateFooterDraft({ rankSubtitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* 2. Quick Links & Action Links Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quick Links */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="text-sm font-extrabold text-slate-900">
                  2A. Cột Liên Kết Nhanh ({footerDraft.quickLinks.length} mục)
                </h4>
                <button
                  type="button"
                  onClick={() =>
                    updateFooterDraft({
                      quickLinks: [...footerDraft.quickLinks, { label: 'Mục mới', target: 'trang-chu' }],
                    })
                  }
                  className="px-3 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} />
                  <span>Thêm liên kết</span>
                </button>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tiêu đề cột</label>
                <input
                  type="text"
                  value={footerDraft.quickLinksTitle}
                  onChange={(e) => updateFooterDraft({ quickLinksTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-2">
                {footerDraft.quickLinks.map((lnk, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={lnk.label}
                      placeholder="Tên hiển thị"
                      onChange={(e) => {
                        const next = [...footerDraft.quickLinks];
                        next[idx] = { ...lnk, label: e.target.value };
                        updateFooterDraft({ quickLinks: next });
                      }}
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-xl"
                    />
                    <select
                      value={lnk.target}
                      onChange={(e) => {
                        const next = [...footerDraft.quickLinks];
                        next[idx] = { ...lnk, target: e.target.value };
                        updateFooterDraft({ quickLinks: next });
                      }}
                      className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="trang-chu">Trang chủ</option>
                      <option value="gioi-thieu">Giới thiệu</option>
                      <option value="khoa-phong">Khoa phòng</option>
                      <option value="bac-si">Bác sĩ</option>
                      <option value="tin-tuc">Tin tức</option>
                      <option value="dat-lich">Đặt lịch</option>
                      <option value="tra-cuu">Tra cứu lịch hẹn</option>
                      <option value="lien-he">Liên hệ</option>
                    </select>
                    {footerDraft.quickLinks.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateFooterDraft({
                            quickLinks: footerDraft.quickLinks.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Action Links */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="text-sm font-extrabold text-slate-900">
                  2B. Cột Cổng Tiếp Đón ({footerDraft.actionLinks.length} mục)
                </h4>
                <button
                  type="button"
                  onClick={() =>
                    updateFooterDraft({
                      actionLinks: [...footerDraft.actionLinks, { label: 'Mục mới', target: 'dat-lich' }],
                    })
                  }
                  className="px-3 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} />
                  <span>Thêm liên kết</span>
                </button>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tiêu đề cột</label>
                <input
                  type="text"
                  value={footerDraft.actionLinksTitle}
                  onChange={(e) => updateFooterDraft({ actionLinksTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-2">
                {footerDraft.actionLinks.map((lnk, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={lnk.label}
                      placeholder="Tên hiển thị"
                      onChange={(e) => {
                        const next = [...footerDraft.actionLinks];
                        next[idx] = { ...lnk, label: e.target.value };
                        updateFooterDraft({ actionLinks: next });
                      }}
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-xl"
                    />
                    <select
                      value={lnk.target}
                      onChange={(e) => {
                        const next = [...footerDraft.actionLinks];
                        next[idx] = { ...lnk, target: e.target.value };
                        updateFooterDraft({ actionLinks: next });
                      }}
                      className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="dat-lich">Đặt lịch</option>
                      <option value="tra-cuu">Tra cứu lịch hẹn</option>
                      <option value="lien-he">Liên hệ</option>
                      <option value="trang-chu">Trang chủ</option>
                      <option value="gioi-thieu">Giới thiệu</option>
                      <option value="khoa-phong">Khoa phòng</option>
                      <option value="bac-si">Bác sĩ</option>
                      <option value="tin-tuc">Tin tức</option>
                    </select>
                    {footerDraft.actionLinks.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateFooterDraft({
                            actionLinks: footerDraft.actionLinks.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Info, Contact & Working Hours */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h4 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              3. Cột Thông Tin Liên Hệ &amp; Giờ Làm Việc
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Tiêu đề cột thông tin</label>
                <input
                  type="text"
                  value={footerDraft.infoTitle}
                  onChange={(e) => updateFooterDraft({ infoTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Email bệnh viện</label>
                <input
                  type="email"
                  value={contactDraft.email}
                  onChange={(e) => setContactDraft((prev) => ({ ...prev, email: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Hotline hỗ trợ</label>
                <input
                  type="text"
                  value={contactDraft.hotline}
                  onChange={(e) => setContactDraft((prev) => ({ ...prev, hotline: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono font-bold text-teal-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Phòng Cấp cứu</label>
                <input
                  type="text"
                  value={contactDraft.emergency}
                  onChange={(e) => setContactDraft((prev) => ({ ...prev, emergency: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono font-bold text-rose-600"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="font-bold text-slate-700 block">Địa chỉ hiển thị ở cuối trang</label>
                <input
                  type="text"
                  value={contactDraft.address}
                  onChange={(e) => setContactDraft((prev) => ({ ...prev, address: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Dòng giờ làm việc 1 (Ngày khám)</label>
                <input
                  type="text"
                  value={footerDraft.workingHoursLabel}
                  onChange={(e) => updateFooterDraft({ workingHoursLabel: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Dòng giờ làm việc 2 (Khung giờ Sáng / Chiều)</label>
                <input
                  type="text"
                  value={footerDraft.workingHoursDetail}
                  onChange={(e) => updateFooterDraft({ workingHoursDetail: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* 4. Copyright & Bottom Links */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h4 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              4. Dòng Bản Quyền &amp; Liên Kết Đáy Trang
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-1">
                <label className="font-bold text-slate-700 block">Nội dung dòng bản quyền (Copyright)</label>
                <input
                  type="text"
                  value={footerDraft.copyrightText}
                  onChange={(e) => updateFooterDraft({ copyrightText: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Nhãn liên kết 1 (Chính sách bảo mật)</label>
                <input
                  type="text"
                  value={footerDraft.privacyLabel}
                  onChange={(e) => updateFooterDraft({ privacyLabel: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Nhãn liên kết 2 (Điều khoản dịch vụ)</label>
                <input
                  type="text"
                  value={footerDraft.termsLabel}
                  onChange={(e) => updateFooterDraft({ termsLabel: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
