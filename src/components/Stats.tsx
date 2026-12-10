/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Award, ShieldCheck, HeartPulse, Clock, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Stats() {
  const { siteContent } = useApp();
  const intro = siteContent.intro;

  const renderCardIcon = (iconKey: 'clock' | 'shield' | 'sparkles') => {
    if (iconKey === 'clock') return <Clock className="text-teal-600 h-6 w-6" />;
    if (iconKey === 'shield') return <ShieldCheck className="text-emerald-600 h-6 w-6" />;
    return <Sparkles className="text-teal-700 h-6 w-6" />;
  };

  return (
    <section id="gioi-thieu-tong-quan" className="py-12 md:py-16 bg-gray-50/50">
      <div className="max-w-[1780px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Support Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {intro.supportCards.map((card, idx) => (
            <div
              key={card.id || idx}
              id={`stat-card-${idx}`}
              className="p-6 bg-white rounded-2xl border border-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-teal-300 text-left flex flex-col justify-between"
            >
              <div>
                <div className="p-3 bg-teal-50 rounded-xl w-fit mb-5">
                  {renderCardIcon(card.iconKey)}
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{card.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">{card.desc}</p>
              </div>
              <span className="text-xs font-semibold text-teal-700 pt-3 border-t border-slate-100 block">
                {card.badge}
              </span>
            </div>
          ))}
        </div>

        {/* Introduction Context block */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-16">
          <div className="lg:col-span-7 space-y-5 text-left">
            <span className="text-xs font-bold text-teal-700 tracking-widest uppercase block">
              {intro.historyEyebrow}
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {intro.historyTitle}
            </h2>
            <p className="text-slate-600 text-sm leading-relaxed">
              {intro.historyDescription}
            </p>
            <div className="text-slate-700 text-sm leading-relaxed border border-teal-200/80 bg-teal-50/40 p-4 rounded-2xl italic">
              {intro.historyQuote}
            </div>
          </div>
          <div className="lg:col-span-5 relative mt-6 lg:mt-0 text-left">
            {/* Awards & Quality Commitment Card */}
            <div className="p-8 bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950 text-white rounded-2xl shadow-lg border border-slate-800">
              <div className="flex items-center gap-2.5 mb-5">
                <HeartPulse size={24} className="text-emerald-400" />
                <span className="text-xs font-bold tracking-wider uppercase text-emerald-300">{intro.awardsEyebrow}</span>
              </div>
              <h3 className="text-lg md:text-xl font-extrabold mb-4 text-white">{intro.awardsTitle}</h3>
              <ul className="space-y-4 text-xs text-slate-200 leading-relaxed">
                {intro.awardsList.map((award, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <Award size={18} className="text-amber-400 shrink-0 mt-0.5" />
                    <span>{award}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Stats Numbers Counter Display */}
        <div className="p-8 bg-white rounded-2xl border border-slate-200 shadow-sm grid grid-cols-2 lg:grid-cols-4 gap-8">
          {intro.statItems.map((stat, idx) => (
            <div key={stat.id || idx} className="text-center space-y-1.5" id={`stat-item-${idx}`}>
              <div className="text-2xl md:text-4xl font-extrabold text-teal-700 font-mono tabular-nums">
                {stat.value}
              </div>
              <div className="text-xs font-bold text-slate-900 tracking-wide">
                {stat.label}
              </div>
              <div className="text-[11px] text-slate-500 leading-relaxed">
                {stat.sub}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
