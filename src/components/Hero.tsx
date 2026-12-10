/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface HeroProps {
  onBtnClick: (sectionId: string) => void;
}

export default function Hero({ onBtnClick }: HeroProps) {
  const { siteContent } = useApp();
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = siteContent.home.heroSlides;
  const activeIndex = slides.length > 0 ? currentSlide % slides.length : 0;

  useEffect(() => {
    if (slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [slides.length]);

  const handleNext = () => {
    if (slides.length === 0) return;
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const handlePrev = () => {
    if (slides.length === 0) return;
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  if (slides.length === 0) return null;
  const activeSlide = slides[activeIndex];

  return (
    <section id="trang-chu" className="relative w-full min-h-[500px] md:min-h-[620px] bg-slate-900 overflow-hidden">
      {/* Slider Background wrapper */}
      <div className="absolute inset-0 w-full h-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeIndex}
            initial={{ opacity: 0.2, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.2 }}
            transition={{ duration: 1 }}
            className="absolute inset-0 w-full h-full"
          >
            {/* Background Image with optimized filter overlay */}
            <div
              className="absolute inset-0 bg-cover bg-center transition-transform"
              style={{ backgroundImage: `url(${activeSlide.image})` }}
            />
            {/* Visual gradient overlay to ensure text contrast */}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Decorative floating grids */}
      <div className="absolute top-10 right-10 w-72 h-72 bg-teal-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-10 left-10 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />

      {/* Slide Content wrapper */}
      <div className="relative max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8 py-20 md:py-28 min-h-[500px] md:min-h-[600px] flex flex-col justify-center text-white z-10 text-left">
        <div className="max-w-3xl">
          {/* Eyebrow Tagline */}
          <motion.span
            key={`tag-${activeIndex}`}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="inline-block text-xs font-bold text-emerald-300 tracking-widest uppercase mb-3"
          >
            {activeSlide.tag} · {activeSlide.subtitle}
          </motion.span>

          {/* Main Display Title */}
          <motion.h1
            key={`title-${activeIndex}`}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 90, delay: 0.25 }}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.15] mb-5 text-white"
          >
            {activeSlide.title}
          </motion.h1>

          {/* Description */}
          <motion.p
            key={`desc-${activeIndex}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.92 }}
            transition={{ delay: 0.4 }}
            className="text-sm md:text-base text-slate-200 leading-relaxed mb-8 max-w-xl"
          >
            {activeSlide.description}
          </motion.p>

          {/* Call to Actions */}
          <motion.div
            key={`btns-${activeIndex}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5"
          >
            <button
              id={`hero-cta-primary-${activeIndex}`}
              type="button"
              onClick={() => onBtnClick(activeSlide.ctaTarget)}
              className="bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white font-bold text-sm px-6 py-3.5 rounded-xl transition-all duration-200 shadow-lg shadow-teal-950/30 hover:-translate-y-0.5 cursor-pointer flex items-center justify-center gap-2 min-h-[46px]"
            >
              <Calendar size={16} />
              <span>{activeSlide.ctaText}</span>
            </button>

            <button
              id={`hero-cta-secondary-${activeIndex}`}
              type="button"
              onClick={() => onBtnClick(activeSlide.secondaryTarget)}
              className="bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white border border-white/25 font-bold text-sm px-6 py-3.5 rounded-xl transition-all duration-200 hover:-translate-y-0.5 cursor-pointer text-center min-h-[46px]"
            >
              {activeSlide.secondaryText}
            </button>
          </motion.div>
        </div>
      </div>

      {/* Control Dots in right bottom */}
      <div className="absolute bottom-6 right-4 md:right-10 flex items-center gap-2 z-20">
        {slides.map((_, index) => (
          <button
            key={index}
            id={`slide-dot-${index}`}
            onClick={() => setCurrentSlide(index)}
            className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
              activeIndex === index ? 'w-8 bg-teal-400' : 'w-2.5 bg-white/40 hover:bg-white/70'
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>

      {/* Left and Right arrows */}
      <button
        id="hero-slide-prev"
        onClick={handlePrev}
        className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-all cursor-pointer hidden md:flex"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        id="hero-slide-next"
        onClick={handleNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-all cursor-pointer hidden md:flex"
      >
        <ChevronRight size={20} />
      </button>
    </section>
  );
}
