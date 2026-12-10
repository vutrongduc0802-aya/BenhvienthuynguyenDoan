/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  Heart,
  Share2,
  Copy,
  Check,
  Calendar,
  Clock,
  UserCheck,
  ZoomIn,
  X,
  ChevronLeft,
  ArrowRight,
  Newspaper,
  Image as ImageIcon,
  ExternalLink,
} from 'lucide-react';
import { NewsArticle, NewsArticleImage, NewsCategoryId } from '../types';
import { useApp } from '../context/AppContext';

export interface NewsCategoryMeta {
  id: NewsCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  accentText: string;
}

export const NEWS_CATEGORIES: NewsCategoryMeta[] = [
  {
    id: 'tin-tuc',
    label: 'Tin Tức Hoạt Động',
    shortLabel: 'Hoạt động',
    description:
      'Cập nhật sự kiện, trang thiết bị mới, chuyển đổi số và các hoạt động chuyên môn nổi bật tại Bệnh viện Đa khoa Thủy Nguyên.',
    accentText: 'text-teal-700',
  },
  {
    id: 'kien-thuc',
    label: 'Y Học Thường Thức',
    shortLabel: 'Y học thường thức',
    description:
      'Cẩm nang phòng bệnh, hướng dẫn xử trí ban đầu và lời khuyên chăm sóc sức khỏe chủ động từ đội ngũ bác sĩ chuyên khoa.',
    accentText: 'text-indigo-700',
  },
  {
    id: 'thong-bao',
    label: 'Thông Báo & BHYT',
    shortLabel: 'Thông báo BHYT',
    description:
      'Thông tin chính sách Bảo hiểm Y tế, lịch khám chữa bệnh định kỳ, chương trình tầm soát cộng đồng và hướng dẫn thủ tục.',
    accentText: 'text-amber-700',
  },
];

export function getCategoryMeta(catId: string): NewsCategoryMeta {
  return (
    NEWS_CATEGORIES.find((c) => c.id === catId) || {
      id: 'tin-tuc',
      label: 'Tin Tức Hoạt Động',
      shortLabel: 'Hoạt động',
      description: '',
      accentText: 'text-teal-700',
    }
  );
}

export function SafeNewsImage({
  src,
  alt,
  className = '',
  onClick,
}: {
  src?: string;
  alt: string;
  className?: string;
  onClick?: () => void;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-slate-100 via-teal-50/60 to-slate-200 flex flex-col items-center justify-center text-slate-400 p-4 text-center ${className}`}
      >
        <ImageIcon size={28} className="mb-1.5 text-teal-600/60" />
        <span className="text-[11px] font-semibold text-slate-500 line-clamp-2 max-w-[220px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      onClick={onClick}
      className={className}
    />
  );
}

interface NewsArticleDetailPageProps {
  article: NewsArticle;
  relatedArticles: NewsArticle[];
  onGoHome: () => void;
  onBackToNewsHub: () => void;
  onOpenCategory: (category: NewsCategoryId) => void;
  onOpenArticle: (articleId: string, category: NewsCategoryId) => void;
}

export default function NewsArticleDetailPage({
  article,
  relatedArticles,
  onGoHome,
  onBackToNewsHub,
  onOpenCategory,
  onOpenArticle,
}: NewsArticleDetailPageProps) {
  const {
    likedNewsIds,
    incrementNewsViews,
    toggleNewsLike,
    incrementNewsShares,
    notify,
  } = useApp();

  const [readProgress, setReadProgress] = useState(0);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const viewedArticleRef = useRef<string | null>(null);
  const shareMenuContainerRef = useRef<HTMLDivElement | null>(null);

  const categoryMeta = getCategoryMeta(article.category);
  const isLiked = likedNewsIds.includes(article.id);
  const galleryImages = article.galleryImages || [];

  // All zoomable images: cover image (0) + embedded gallery images (1..n)
  const allZoomImages: NewsArticleImage[] = useMemo(() => {
    const items: NewsArticleImage[] = [];
    if (article.imageUrl) {
      items.push({ url: article.imageUrl, caption: article.title });
    }
    galleryImages.forEach((img) => {
      if (img.url?.trim()) items.push(img);
    });
    return items;
  }, [article.imageUrl, article.title, galleryImages]);

  // Increment view count once per opened article view and reset transient menus
  useEffect(() => {
    setShareMenuOpen(false);
    setCopiedLink(false);
    setLightboxIdx(null);
    if (viewedArticleRef.current !== article.id) {
      viewedArticleRef.current = article.id;
      incrementNewsViews(article.id);
    }
  }, [article.id]);

  // Close share menu on outside click
  useEffect(() => {
    if (!shareMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        shareMenuContainerRef.current &&
        !shareMenuContainerRef.current.contains(e.target as Node)
      ) {
        setShareMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [shareMenuOpen]);

  // Scroll reading progress bar
  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(100);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [article.id]);

  const getArticleShareUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('page', 'tin-tuc');
    url.searchParams.set('category', article.category);
    url.searchParams.set('article', article.id);
    return url.toString();
  };

  const handleToggleLike = async () => {
    const nextLiked = await toggleNewsLike(article.id);
    notify(
      nextLiked ? 'Đã thả tim bài viết!' : 'Đã bỏ thả tim bài viết.',
      nextLiked ? 'success' : 'info'
    );
  };

  const handleCopyShareLink = async () => {
    const shareUrl = getArticleShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard fallback not blocking share count
    }
    await incrementNewsShares(article.id);
    notify('Đã sao chép liên kết bài viết để chia sẻ!', 'success');
    setShareMenuOpen(false);
  };

  const handleNativeShare = async () => {
    const shareUrl = getArticleShareUrl();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: article.title,
          text: article.summary,
          url: shareUrl,
        });
        await incrementNewsShares(article.id);
        notify('Đã chia sẻ bài viết thành công!', 'success');
        setShareMenuOpen(false);
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    setShareMenuOpen((prev) => !prev);
  };

  const handleExternalShareClick = async () => {
    await incrementNewsShares(article.id);
    setShareMenuOpen(false);
    notify('Cảm ơn bạn đã chia sẻ bài viết!', 'success');
  };

  // Parse content blocks with embedded [IMG:n] markers OR auto-interleave galleryImages
  type ContentBlock =
    | { type: 'paragraph'; text: string }
    | { type: 'image'; image: NewsArticleImage; figureNum: number; zoomIndex: number };

  const renderedBlocks: ContentBlock[] = useMemo(() => {
    const rawParagraphs = (article.content || '')
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    const hasExplicitMarkers = rawParagraphs.some((p) => /\[IMG:\d+\]/i.test(p));
    const blocks: ContentBlock[] = [];
    const usedImageIndices = new Set<number>();

    if (hasExplicitMarkers) {
      rawParagraphs.forEach((segment) => {
        const parts = segment.split(/(\[IMG:\d+\])/gi);
        parts.forEach((part) => {
          const match = part.match(/^\[IMG:(\d+)\]$/i);
          if (match) {
            const idx = Number(match[1]) - 1;
            const imgObj = galleryImages[idx];
            if (imgObj && imgObj.url) {
              usedImageIndices.add(idx);
              blocks.push({
                type: 'image',
                image: imgObj,
                figureNum: idx + 1,
                zoomIndex: (article.imageUrl ? 1 : 0) + idx,
              });
            }
          } else if (part.trim()) {
            blocks.push({ type: 'paragraph', text: part.trim() });
          }
        });
      });

      // Append any remaining galleryImages that weren't explicitly tagged
      galleryImages.forEach((imgObj, idx) => {
        if (!usedImageIndices.has(idx) && imgObj.url) {
          blocks.push({
            type: 'image',
            image: imgObj,
            figureNum: idx + 1,
            zoomIndex: (article.imageUrl ? 1 : 0) + idx,
          });
        }
      });
    } else {
      // Automatically weave galleryImages evenly inside paragraphs
      const totalParagraphs = rawParagraphs.length;
      const totalImages = galleryImages.length;

      if (totalParagraphs === 0) {
        galleryImages.forEach((imgObj, idx) => {
          if (imgObj.url) {
            blocks.push({
              type: 'image',
              image: imgObj,
              figureNum: idx + 1,
              zoomIndex: (article.imageUrl ? 1 : 0) + idx,
            });
          }
        });
      } else {
        let nextImgIdx = 0;
        rawParagraphs.forEach((para, pIdx) => {
          blocks.push({ type: 'paragraph', text: para });
          if (nextImgIdx < totalImages) {
            const step = Math.max(1, Math.floor(totalParagraphs / (totalImages + 1)));
            if ((pIdx + 1) % step === 0 || pIdx === totalParagraphs - 1) {
              const imgObj = galleryImages[nextImgIdx];
              if (imgObj?.url) {
                blocks.push({
                  type: 'image',
                  image: imgObj,
                  figureNum: nextImgIdx + 1,
                  zoomIndex: (article.imageUrl ? 1 : 0) + nextImgIdx,
                });
              }
              nextImgIdx += 1;
            }
          }
        });

        while (nextImgIdx < totalImages) {
          const imgObj = galleryImages[nextImgIdx];
          if (imgObj?.url) {
            blocks.push({
              type: 'image',
              image: imgObj,
              figureNum: nextImgIdx + 1,
              zoomIndex: (article.imageUrl ? 1 : 0) + nextImgIdx,
            });
          }
          nextImgIdx += 1;
        }
      }
    }

    return blocks;
  }, [article.content, article.imageUrl, galleryImages]);

  const encodedShareUrl = encodeURIComponent(getArticleShareUrl());
  const encodedTitle = encodeURIComponent(article.title);

  return (
    <div className="bg-slate-50 min-h-[75vh] pb-16">
      {/* Subtle reading progress bar */}
      <div className="w-full h-1 bg-slate-200 sticky top-0 z-30">
        <div
          className="h-full bg-teal-600 transition-all duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Hierarchical Breadcrumb Bar: Trang chủ > Tin tức > Danh mục > Bài viết */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs shadow-sm"
        >
          <ol className="flex flex-wrap items-center gap-1.5 text-slate-500 min-w-0">
            <li>
              <button
                type="button"
                onClick={onGoHome}
                className="hover:text-teal-700 font-medium cursor-pointer transition-colors"
              >
                Trang chủ
              </button>
            </li>
            <ChevronRight size={13} className="text-slate-300 shrink-0" />
            <li>
              <button
                type="button"
                onClick={onBackToNewsHub}
                className="hover:text-teal-700 font-medium cursor-pointer transition-colors"
              >
                Tin tức
              </button>
            </li>
            <ChevronRight size={13} className="text-slate-300 shrink-0" />
            <li>
              <button
                type="button"
                onClick={() => onOpenCategory(article.category)}
                className="hover:text-teal-700 font-bold text-teal-700 cursor-pointer transition-colors"
              >
                {categoryMeta.label}
              </button>
            </li>
            <ChevronRight size={13} className="text-slate-300 shrink-0" />
            <li className="text-slate-800 font-semibold truncate max-w-[260px] sm:max-w-md">
              {article.title}
            </li>
          </ol>

          <button
            type="button"
            onClick={() => onOpenCategory(article.category)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer shrink-0 transition-colors"
          >
            <ArrowLeft size={13} />
            <span>Quay lại {categoryMeta.shortLabel}</span>
          </button>
        </nav>

        {/* Main 2-Column Editorial Canvas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Article Column */}
          <article className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 md:p-10 shadow-sm text-left space-y-6">
            {/* Header & Metadata */}
            <header className="space-y-4 border-b border-slate-100 pb-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => onOpenCategory(article.category)}
                  className={`font-bold hover:underline cursor-pointer ${categoryMeta.accentText}`}
                >
                  {categoryMeta.label}
                </button>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Calendar size={12} className="text-slate-400" />
                  {article.publishDate}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} className="text-slate-400" />
                  {article.readTime}
                </span>
              </div>

              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
                {article.title}
              </h1>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <UserCheck size={14} className="text-teal-600 shrink-0" />
                  <span className="font-semibold">
                    {article.author || 'Ban Biên Tập Y Khoa - BVĐK Thủy Nguyên'}
                  </span>
                </div>

                {/* Top Interactive Metrics Bar: Views, Heart, Share */}
                <div className="flex flex-wrap items-center gap-2 relative">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold font-mono tabular-nums"
                    title="Số lượt xem bài viết"
                  >
                    <Eye size={14} className="text-slate-500" />
                    <span>{(article.views || 0).toLocaleString('vi-VN')} lượt xem</span>
                  </span>

                  <button
                    type="button"
                    id="article-detail-like-btn"
                    onClick={handleToggleLike}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold font-mono tabular-nums cursor-pointer transition-all ${
                      isLiked
                        ? 'bg-rose-50 border-rose-200 text-rose-600 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-rose-200 hover:bg-rose-50/50 text-slate-700'
                    }`}
                  >
                    <Heart
                      size={14}
                      className={isLiked ? 'fill-rose-500 text-rose-500 scale-110 transition-transform' : ''}
                    />
                    <span>{(article.likes || 0).toLocaleString('vi-VN')}</span>
                    <span className="font-sans font-semibold">
                      {isLiked ? 'Đã thả tim' : 'Thả tim'}
                    </span>
                  </button>

                  <div ref={shareMenuContainerRef} className="relative">
                    <button
                      type="button"
                      id="article-detail-share-btn"
                      onClick={handleNativeShare}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-teal-50 hover:border-teal-200 hover:text-teal-800 text-slate-700 text-xs font-bold font-mono tabular-nums cursor-pointer transition-colors"
                    >
                      <Share2 size={14} />
                      <span>{(article.shares || 0).toLocaleString('vi-VN')}</span>
                      <span className="font-sans font-semibold">Chia sẻ</span>
                    </button>

                    {shareMenuOpen && (
                      <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-30 space-y-1 text-xs">
                        <button
                          type="button"
                          onClick={handleCopyShareLink}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            {copiedLink ? (
                              <Check size={14} className="text-emerald-600" />
                            ) : (
                              <Copy size={14} className="text-slate-500" />
                            )}
                            <span>{copiedLink ? 'Đã sao chép link!' : 'Sao chép liên kết'}</span>
                          </span>
                        </button>
                        <a
                          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={handleExternalShareClick}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 font-semibold"
                        >
                          <span>Chia sẻ lên Facebook</span>
                          <ExternalLink size={12} className="text-slate-400" />
                        </a>
                        <a
                          href={`https://zalo.me/share?url=${encodedShareUrl}&title=${encodedTitle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={handleExternalShareClick}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 font-semibold"
                        >
                          <span>Chia sẻ qua Zalo</span>
                          <ExternalLink size={12} className="text-slate-400" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </header>

            {/* Lead Summary */}
            <p className="text-sm md:text-base font-semibold text-slate-800 leading-relaxed bg-slate-50 border border-slate-200/80 rounded-2xl p-4 md:p-5">
              {article.summary}
            </p>

            {/* Primary Cover Figure */}
            {article.imageUrl && (
              <figure className="space-y-2">
                <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 group">
                  <SafeNewsImage
                    src={article.imageUrl}
                    alt={article.title}
                    onClick={() => setLightboxIdx(0)}
                    className="w-full h-full object-cover cursor-pointer transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(0)}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/75 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer opacity-90 group-hover:opacity-100 transition-opacity"
                  >
                    <ZoomIn size={13} />
                    <span>Phóng to</span>
                  </button>
                </div>
                <figcaption className="text-xs text-slate-500 italic text-center">
                  Ảnh minh họa: {article.title}
                </figcaption>
              </figure>
            )}

            {/* Editorial Article Body with Interleaved Inline Images */}
            <div className="space-y-5 max-w-prose text-[15px] text-slate-700 leading-[1.8]">
              {renderedBlocks.map((block, index) => {
                if (block.type === 'paragraph') {
                  return (
                    <p key={index} className="whitespace-pre-line">
                      {block.text}
                    </p>
                  );
                }

                return (
                  <figure
                    key={index}
                    className="my-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
                  >
                    <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 group">
                      <SafeNewsImage
                        src={block.image.url}
                        alt={block.image.caption || `Hình ${block.figureNum} - ${article.title}`}
                        onClick={() => setLightboxIdx(block.zoomIndex)}
                        className="w-full h-full object-cover cursor-pointer transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                      <button
                        type="button"
                        onClick={() => setLightboxIdx(block.zoomIndex)}
                        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/75 hover:bg-slate-900 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <ZoomIn size={12} />
                        <span>Xem rõ</span>
                      </button>
                    </div>
                    <figcaption className="text-xs text-slate-600 px-1 flex items-start gap-2">
                      <span className="font-mono font-bold text-teal-700 shrink-0">
                        Hình {block.figureNum}.
                      </span>
                      <span className="italic">
                        {block.image.caption || `Hình ảnh thực tế trong bài viết "${article.title}"`}
                      </span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>

            {/* Bottom Engagement & Return Footer */}
            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleLike}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                    isLiked
                      ? 'bg-rose-600 border-rose-600 text-white shadow-sm'
                      : 'bg-rose-50 border-rose-200 hover:bg-rose-100 text-rose-700'
                  }`}
                >
                  <Heart size={15} className={isLiked ? 'fill-white' : ''} />
                  <span>
                    {isLiked ? 'Đã thả tim' : 'Thả tim bài viết'} ({(article.likes || 0).toLocaleString('vi-VN')})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold cursor-pointer transition-colors"
                >
                  {copiedLink ? <Check size={15} /> : <Share2 size={15} />}
                  <span>
                    {copiedLink
                      ? 'Đã sao chép liên kết!'
                      : `Chia sẻ bài viết (${(article.shares || 0).toLocaleString('vi-VN')})`}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onOpenCategory(article.category)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-teal-700 cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Xem thêm bài trong mục {categoryMeta.shortLabel}</span>
              </button>
            </div>
          </article>

          {/* Right Editorial Sidebar */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24 text-left">
            {/* Article Stats & Category Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Thông tin chuyên mục
              </h3>
              <div className="space-y-2">
                <p className="text-sm font-extrabold text-slate-900">{categoryMeta.label}</p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {categoryMeta.description}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <span className="block text-[11px] text-slate-500">Lượt xem</span>
                  <strong className="text-sm font-extrabold text-slate-900 font-mono tabular-nums">
                    {(article.views || 0).toLocaleString('vi-VN')}
                  </strong>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50/70">
                  <span className="block text-[11px] text-rose-600">Thả tim</span>
                  <strong className="text-sm font-extrabold text-rose-700 font-mono tabular-nums">
                    {(article.likes || 0).toLocaleString('vi-VN')}
                  </strong>
                </div>
                <div className="p-2.5 rounded-xl bg-teal-50/70">
                  <span className="block text-[11px] text-teal-700">Chia sẻ</span>
                  <strong className="text-sm font-extrabold text-teal-800 font-mono tabular-nums">
                    {(article.shares || 0).toLocaleString('vi-VN')}
                  </strong>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenCategory(article.category)}
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Newspaper size={14} />
                  <span>Trang chuyên mục {categoryMeta.shortLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToNewsHub}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  Về trang Tin tức chính
                </button>
              </div>
            </div>

            {/* Related Articles in Same Category */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Bài viết cùng chuyên mục
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenCategory(article.category)}
                  className="text-xs font-bold text-teal-700 hover:underline cursor-pointer"
                >
                  Tất cả
                </button>
              </div>

              {relatedArticles.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  Hiện chưa có thêm bài viết khác trong chuyên mục này.
                </p>
              ) : (
                <div className="space-y-3">
                  {relatedArticles.map((rel) => (
                    <div
                      key={rel.id}
                      onClick={() => onOpenArticle(rel.id, rel.category)}
                      className="group flex gap-3 p-2.5 rounded-xl border border-slate-100 hover:border-teal-200 hover:bg-slate-50/80 cursor-pointer transition-all"
                    >
                      <div className="w-20 h-16 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                        <SafeNewsImage
                          src={rel.imageUrl}
                          alt={rel.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <h4 className="text-xs font-bold text-slate-900 group-hover:text-teal-700 line-clamp-2 leading-snug">
                          {rel.title}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono tabular-nums">
                          <span>{rel.publishDate}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Eye size={11} />
                            {rel.views || 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Heart size={11} />
                            {rel.likes || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Category Directory Links */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Danh mục tin tức
              </h3>
              <div className="space-y-1.5">
                {NEWS_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onOpenCategory(cat.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      cat.id === article.category
                        ? 'bg-teal-50 text-teal-800 border border-teal-200'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <ArrowRight size={13} />
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Article Images Lightbox */}
      {lightboxIdx !== null && allZoomImages[lightboxIdx] && (
        <div
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-[1050] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full flex flex-col items-center gap-3"
          >
            <div className="w-full flex items-center justify-between text-white text-xs px-1">
              <span className="font-bold">
                Hình ảnh {lightboxIdx + 1} / {allZoomImages.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                aria-label="Đóng xem ảnh"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative w-full flex items-center justify-center">
              {allZoomImages.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx(
                      (lightboxIdx - 1 + allZoomImages.length) % allZoomImages.length
                    )
                  }
                  className="absolute left-2 p-2.5 rounded-full bg-white/20 hover:bg-white/35 text-white cursor-pointer"
                >
                  <ChevronLeft size={20} />
                </button>
              )}

              <img
                src={allZoomImages[lightboxIdx].url}
                alt={allZoomImages[lightboxIdx].caption || article.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[78vh] object-contain rounded-xl bg-white shadow-2xl"
              />

              {allZoomImages.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx + 1) % allZoomImages.length)
                  }
                  className="absolute right-2 p-2.5 rounded-full bg-white/20 hover:bg-white/35 text-white cursor-pointer"
                >
                  <ChevronRight size={20} />
                </button>
              )}
            </div>

            {allZoomImages[lightboxIdx].caption && (
              <p className="text-xs text-slate-200 text-center max-w-2xl">
                {allZoomImages[lightboxIdx].caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
