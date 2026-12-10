/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  tone?: 'danger' | 'primary';
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  tone,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy bỏ',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  const resolvedTone: 'danger' | 'primary' =
    tone || (/(xóa|hủy|khóa|đặt lại|khôi phục)/i.test(title) ? 'danger' : 'primary');

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white border border-slate-200 w-full max-w-sm rounded-2xl p-6 text-left space-y-4 text-xs shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
          <div
            className={`p-2 rounded-xl shrink-0 ${
              resolvedTone === 'danger'
                ? 'bg-rose-50 text-rose-600'
                : 'bg-teal-50 text-teal-700'
            }`}
          >
            {resolvedTone === 'danger' ? (
              <AlertTriangle size={18} />
            ) : (
              <CheckCircle2 size={18} />
            )}
          </div>
          <h4 className="font-extrabold text-sm text-slate-900 leading-snug">{title}</h4>
        </div>

        <p className="text-slate-600 text-xs leading-relaxed font-medium">{message}</p>

        <div className="pt-2 border-t border-slate-100 flex justify-end gap-2 text-xs">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold rounded-xl cursor-pointer transition-colors disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={`px-4 py-2 text-white font-bold rounded-xl cursor-pointer shadow-sm transition-colors disabled:opacity-60 ${
              resolvedTone === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-teal-600 hover:bg-teal-700'
            }`}
          >
            {isLoading ? 'Đang xử lý...' : confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
