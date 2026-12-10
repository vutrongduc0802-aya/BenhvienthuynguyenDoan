/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { NewsArticle, NewsCategoryId } from '../types';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Eye,
  Heart,
  Share2,
  Search,
  Newspaper,
  BookOpen,
  Bell,
  SlidersHorizontal,
  Images,
  Check,
} from 'lucide-react';
import NewsArticleDetailPage, {
  NEWS_CATEGORIES,
  SafeNewsImage,
  getCategoryMeta,
} from './NewsArticleDetailPage';

interface NewsSectionProps {
  selectedCategory: NewsCategoryId | null;
  selectedArticleId: string | null;
  onSelectCategory: (category: NewsCategoryId | null) => void;
  onSelectArticle: (articleId: string | null, category?: NewsCategoryId | null) => void;
  onNavigateHome: () => void;
}

type SortMode = 'latest' | 'views' | 'likes';

export default function NewsSection({
  selectedCategory,
  selectedArticleId,
  onSelectCategory,
  onSelectArticle,
  onNavigateHome,
}: NewsSectionProps) {
  const {
    newsArticles,
    likedNewsIds,
    toggleNewsLike,
    incrementNewsShares,
    notify,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('latest');
  const [copiedArticleId, setCopiedArticleId] = useState<string | null>(null);

  const selectedArticle: NewsArticle | null = useMemo(() => {
    if (!selectedArticleId) return null;
    return newsArticles.find((a) => a.id === selectedArticleId) || null;
  }, [newsArticles, selectedArticleId]);

  const sortArticles = (list: NewsArticle[], mode: SortMode): NewsArticle[] => {
    const copy = [...list];
    if (mode === 'views') {
      return copy.sort((a, b) => (b.views || 0) - (a.views || 0));
    }
    if (mode === 'likes') {
      return copy.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    }
    return copy;
  };

  const handleCardLike = async (e: React.MouseEvent, articleId: string) => {
    e.stopPropagation();
    const liked = await toggleNewsLike(articleId);
    notify(
      liked ? 'Đã thả tim bài viết!' : 'Đã bỏ thả tim bài viết.',
      liked ? 'success' : 'info'
    );
  };

  const handleCardShare = async (e: React.MouseEvent, article: NewsArticle) => {
    e.stopPropagation();
    const url = new URL(window.location.href);
    url.searchParams.set('page', 'tin-tuc');
    url.searchParams.set('category', article.category);
    url.searchParams.set('article', article.id);
    const shareUrl = url.toString();

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: article.title,
          text: article.summary,
          url: shareUrl,
        });
        await incrementNewsShares(article.id);
        notify('Đã chia sẻ bài viết thành công!', 'success');
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedArticleId(article.id);
      setTimeout(() => setCopiedArticleId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
    await incrementNewsShares(article.id);
    notify('Đã sao chép liên kết bài viết để chia sẻ!', 'success');
  };

  const getCategoryIcon = (catId: NewsCategoryId) => {
    switch (catId) {
      case 'tin-tuc':
        return Newspaper;
      case 'kien-thuc':
        return BookOpen;
      case 'thong-bao':
        return Bell;
    }
  };

  // LEVEL 3: TRANG CON BÀI TIN TỨC
  if (selectedArticle) {
    const related = newsArticles
      .filter((a) => a.category === selectedArticle.category && a.id !== selectedArticle.id)
      .slice(0, 4);

    return (
      <NewsArticleDetailPage
        article={selectedArticle}
        relatedArticles={related}
        onGoHome={onNavigateHome}
        onBackToNewsHub={() => {
          onSelectArticle(null, null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCategory={(cat) => {
          onSelectArticle(null, cat);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenArticle={(id, cat) => {
          onSelectArticle(id, cat);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Reusable Article Card
  const renderArticleCard = (article: NewsArticle) => {
    const catMeta = getCategoryMeta(article.category);
    const isLiked = likedNewsIds.includes(article.id);
    const isCopied = copiedArticleId === article.id;
    const inlineImgCount = article.galleryImages?.length || 0;

    return (
      <article
        key={article.id}
        id={`article-card-${article.id}`}
        onClick={() => {
          onSelectArticle(article.id, article.category);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="bg-white border border-slate-200 hover:border-teal-300 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer text-left"
      >
        <div>
          <div className="relative aspect-video overflow-hidden bg-slate-100">
            <SafeNewsImage
              src={article.imageUrl}
              alt={article.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {inlineImgCount > 0 && (
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/75 text-white text-[11px] font-semibold">
                <Images size={12} />
                <span>+{inlineImgCount} ảnh trong bài</span>
              </span>
            )}
          </div>

          <div className="p-5 space-y-2.5">
            {/* Unboxed clean metadata */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-medium">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCategory(article.category);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`font-bold hover:underline cursor-pointer ${catMeta.accentText}`}
              >
                {catMeta.shortLabel}
              </button>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{article.publishDate}</span>
              <span aria-hidden="true">·</span>
              <span>{article.readTime}</span>
            </div>

            <h3 className="text-sm md:text-[15px] font-extrabold text-slate-900 group-hover:text-teal-700 transition-colors leading-snug line-clamp-2">
              {article.title}
            </h3>

            <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
              {article.summary}
            </p>
          </div>
        </div>

        {/* Interactive Engagement + Read Action Footer */}
        <div className="px-5 pb-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono tabular-nums">
            <span
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50"
              title="Lượt xem"
            >
              <Eye size={12} className="text-slate-400" />
              <span>{(article.views || 0).toLocaleString('vi-VN')}</span>
            </span>

            <button
              type="button"
              onClick={(e) => handleCardLike(e, article.id)}
              title={isLiked ? 'Bỏ thả tim' : 'Thả tim bài viết'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border transition-colors cursor-pointer ${
                isLiked
                  ? 'bg-rose-50 border-rose-200 text-rose-600 font-bold'
                  : 'bg-white border-slate-200 hover:border-rose-200 hover:bg-rose-50/50 text-slate-600'
              }`}
            >
              <Heart size={12} className={isLiked ? 'fill-rose-500 text-rose-500' : ''} />
              <span>{(article.likes || 0).toLocaleString('vi-VN')}</span>
            </button>

            <button
              type="button"
              onClick={(e) => handleCardShare(e, article)}
              title="Chia sẻ bài viết"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800 text-slate-600 transition-colors cursor-pointer"
            >
              {isCopied ? (
                <Check size={12} className="text-emerald-600" />
              ) : (
                <Share2 size={12} />
              )}
              <span>{(article.shares || 0).toLocaleString('vi-VN')}</span>
            </button>
          </div>

          <button
            id={`article-read-btn-${article.id}`}
            type="button"
            className="text-xs font-bold text-teal-700 flex items-center gap-1 group-hover:text-teal-800 transition-all cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>Đọc bài</span>
            <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </article>
    );
  };

  // LEVEL 2: TRANG CON DANH MỤC TIN TỨC
  if (selectedCategory) {
    const activeCatMeta = getCategoryMeta(selectedCategory);
    const ActiveCatIcon = getCategoryIcon(selectedCategory);
    const categoryArticles = newsArticles.filter((a) => a.category === selectedCategory);
    const searchedInCat = categoryArticles.filter(
      (a) =>
        !normalizedQuery ||
        a.title.toLowerCase().includes(normalizedQuery) ||
        a.summary.toLowerCase().includes(normalizedQuery) ||
        a.content.toLowerCase().includes(normalizedQuery)
    );
    const sortedCatArticles = sortArticles(searchedInCat, sortMode);

    const totalCatViews = categoryArticles.reduce((acc, a) => acc + (a.views || 0), 0);
    const totalCatLikes = categoryArticles.reduce((acc, a) => acc + (a.likes || 0), 0);

    return (
      <section className="bg-slate-50 min-h-[75vh] pb-16">
        {/* Category Header Banner */}
        <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white py-10 border-b border-slate-800">
          <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 space-y-5 text-left">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
              <button
                type="button"
                onClick={onNavigateHome}
                className="hover:text-white cursor-pointer"
              >
                Trang chủ
              </button>
              <ChevronRight size={13} className="text-slate-500" />
              <button
                type="button"
                onClick={() => {
                  onSelectCategory(null);
                  setSearchQuery('');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-white cursor-pointer"
              >
                Tin tức
              </button>
              <ChevronRight size={13} className="text-slate-500" />
              <span className="font-bold text-emerald-300">{activeCatMeta.label}</span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-300">
                  <ActiveCatIcon size={15} />
                  <span>Chuyên Mục Tin Tức</span>
                </div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                  {activeCatMeta.label}
                </h1>
                <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
                  {activeCatMeta.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs">
                  <span className="text-slate-300 block text-[11px]">Bài viết</span>
                  <strong className="text-base font-extrabold font-mono tabular-nums text-white">
                    {categoryArticles.length}
                  </strong>
                </div>
                <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs">
                  <span className="text-slate-300 block text-[11px]">Tổng lượt xem</span>
                  <strong className="text-base font-extrabold font-mono tabular-nums text-emerald-300">
                    {totalCatViews.toLocaleString('vi-VN')}
                  </strong>
                </div>
                <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs">
                  <span className="text-slate-300 block text-[11px]">Yêu thích</span>
                  <strong className="text-base font-extrabold font-mono tabular-nums text-rose-300">
                    {totalCatLikes.toLocaleString('vi-VN')}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Category Subpage Toolbar & Content */}
        <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 pt-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Switch between News Hub and Category Subpages */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onSelectCategory(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft size={13} />
                <span>Tất cả Tin tức</span>
              </button>

              {NEWS_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  id={`news-subcat-${cat.id}`}
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                    selectedCategory === cat.id
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Search + Sort */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              <div className="relative flex-1 sm:w-60">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Tìm trong danh mục..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <SlidersHorizontal size={13} className="text-slate-400" />
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
                >
                  <option value="latest">Mới nhất</option>
                  <option value="views">Xem nhiều nhất</option>
                  <option value="likes">Thả tim nhiều nhất</option>
                </select>
              </div>
            </div>
          </div>

          {sortedCatArticles.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
              <p className="text-sm font-bold text-slate-700">
                Không tìm thấy bài viết phù hợp trong mục {activeCatMeta.label}.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
              >
                Xóa bộ lọc tìm kiếm
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedCatArticles.map(renderArticleCard)}
            </div>
          )}
        </div>
      </section>
    );
  }

  // LEVEL 1: TRANG TIN TỨC CHÍNH (CHIA THEO DANH MỤC TIN TỨC)
  const matchingAll = (newsArticles || []).filter(
    (a) =>
      !normalizedQuery ||
      a.title.toLowerCase().includes(normalizedQuery) ||
      a.summary.toLowerCase().includes(normalizedQuery) ||
      a.content.toLowerCase().includes(normalizedQuery)
  );

  const sortedSpotlightList = sortArticles(matchingAll, 'views');
  const leadArticle = sortedSpotlightList[0] || null;
  const totalViews = (newsArticles || []).reduce((sum, a) => sum + (a.views || 0), 0);
  const totalLikes = (newsArticles || []).reduce((sum, a) => sum + (a.likes || 0), 0);

  return (
    <section id="tin-tuc" className="bg-slate-50 min-h-[75vh] pb-20">
      {/* Dedicated News Page Editorial Hero */}
      <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950 text-white py-12 border-b border-slate-800">
        <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 space-y-6 text-left">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <span className="text-xs font-bold text-emerald-300 uppercase tracking-widest block">
                Cổng Thông Tin Truyền Thông Y Khoa
              </span>
              <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight leading-tight text-white">
                Tin Tức &amp; Cẩm Nang Sức Khỏe
              </h1>
              <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
                Chuyên trang cập nhật hoạt động Bệnh viện Đa khoa Thủy Nguyên, kiến thức phòng bệnh từ bác sĩ chuyên khoa và thông báo chính sách Bảo hiểm Y tế.
              </p>
            </div>

            {/* Search & Live Stats */}
            <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <div className="relative sm:w-72">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Tìm kiếm tin bài, cẩm nang..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-300 text-xs focus:outline-none focus:bg-white/15 focus:border-emerald-400"
                />
              </div>

              <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-slate-200">
                  <Eye size={13} className="text-emerald-300" />
                  <strong>{totalViews.toLocaleString('vi-VN')}</strong>
                </span>
                <span className="text-slate-500">·</span>
                <span className="inline-flex items-center gap-1.5 text-slate-200">
                  <Heart size={13} className="text-rose-300" />
                  <strong>{totalLikes.toLocaleString('vi-VN')}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* 3 Category Subpage Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {NEWS_CATEGORIES.map((cat) => {
              const Icon = getCategoryIcon(cat.id);
              const items = (newsArticles || []).filter((a) => a.category === cat.id);
              const catViews = items.reduce((s, a) => s + (a.views || 0), 0);
              return (
                <button
                  key={cat.id}
                  id={`news-category-card-${cat.id}`}
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-left p-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 hover:border-emerald-400/60 transition-all cursor-pointer group flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300">
                        <Icon size={17} />
                      </span>
                      <div>
                        <h2 className="text-sm font-extrabold text-white group-hover:text-emerald-200 transition-colors">
                          {cat.label}
                        </h2>
                        <p className="text-[11px] text-slate-300 font-mono tabular-nums">
                          {items.length} bài viết · {catViews.toLocaleString('vi-VN')} lượt xem
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      size={15}
                      className="text-emerald-300 shrink-0 mt-1 transition-transform group-hover:translate-x-1"
                    />
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 pt-10 space-y-12">
        {/* Featured Lead Story */}
        {leadArticle && !normalizedQuery && (
          <div
            onClick={() => {
              onSelectArticle(leadArticle.id, leadArticle.category);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="bg-white border border-slate-200 hover:border-teal-300 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all grid grid-cols-1 lg:grid-cols-12 items-stretch cursor-pointer group text-left"
          >
            <div className="lg:col-span-7 relative min-h-[260px] lg:min-h-[340px] bg-slate-100 overflow-hidden">
              <SafeNewsImage
                src={leadArticle.imageUrl}
                alt={leadArticle.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>

            <div className="lg:col-span-5 p-6 md:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-extrabold uppercase tracking-wider text-teal-700">
                    Tin Nổi Bật
                  </span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCategory(leadArticle.category);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="font-semibold text-slate-700 hover:text-teal-700 hover:underline cursor-pointer"
                  >
                    {getCategoryMeta(leadArticle.category).label}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{leadArticle.publishDate}</span>
                </div>

                <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 group-hover:text-teal-700 transition-colors leading-snug">
                  {leadArticle.title}
                </h2>

                <p className="text-xs md:text-sm text-slate-600 leading-relaxed line-clamp-4">
                  {leadArticle.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Eye size={14} className="text-slate-400" />
                    {(leadArticle.views || 0).toLocaleString('vi-VN')}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleCardLike(e, leadArticle.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border cursor-pointer ${
                      likedNewsIds.includes(leadArticle.id)
                        ? 'bg-rose-50 border-rose-200 text-rose-600 font-bold'
                        : 'border-slate-200 hover:bg-rose-50 text-slate-600'
                    }`}
                  >
                    <Heart
                      size={13}
                      className={
                        likedNewsIds.includes(leadArticle.id) ? 'fill-rose-500 text-rose-500' : ''
                      }
                    />
                    {(leadArticle.likes || 0).toLocaleString('vi-VN')}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleCardShare(e, leadArticle)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-teal-50 text-slate-600 cursor-pointer"
                  >
                    <Share2 size={13} />
                    {(leadArticle.shares || 0).toLocaleString('vi-VN')}
                  </button>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 group-hover:text-teal-800">
                  <span>Đọc bài chi tiết</span>
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Search Empty State */}
        {normalizedQuery && matchingAll.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
            <p className="text-sm font-bold text-slate-700">
              Không tìm thấy bài viết nào khớp với từ khóa &ldquo;{searchQuery}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
            >
              Hiển thị tất cả tin tức
            </button>
          </div>
        )}

        {/* Sections Divided by News Category */}
        <div className="space-y-12">
          {NEWS_CATEGORIES.map((cat) => {
            const Icon = getCategoryIcon(cat.id);
            const catItems = matchingAll.filter((a) => a.category === cat.id);
            if (normalizedQuery && catItems.length === 0) return null;

            return (
              <div key={cat.id} className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-slate-200">
                  <div className="text-left space-y-1">
                    <div className="flex items-center gap-2">
                      <Icon size={17} className="text-teal-700" />
                      <h2 className="text-lg md:text-xl font-extrabold text-slate-900 tracking-tight">
                        {cat.label}
                      </h2>
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        ({catItems.length})
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 max-w-2xl">{cat.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-xs font-bold text-teal-700 cursor-pointer shrink-0 transition-colors self-start sm:self-auto"
                  >
                    <span>Vào chuyên mục {cat.shortLabel}</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                {catItems.length === 0 ? (
                  <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400">
                    Chưa có bài viết nào trong chuyên mục {cat.label}.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {catItems.map(renderArticleCard)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
