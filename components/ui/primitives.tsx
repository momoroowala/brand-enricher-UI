'use client';

import { forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

type BtnVariant = 'olive' | 'terra' | 'ghost' | 'surface' | 'danger';
type BtnSize = 'sm' | 'md';

const BTN: Record<BtnVariant, string> = {
  olive: 'bg-olive-700 text-cream hover:bg-olive-800 active:bg-olive-900 shadow-soft',
  terra: 'bg-terra-500 text-cream hover:bg-terra-600 active:bg-terra-700 shadow-soft',
  surface: 'bg-surface-200 text-surface-900 hover:bg-surface-300 border border-rule',
  ghost: 'bg-transparent text-muted hover:text-ink hover:bg-surface-100',
  danger: 'bg-transparent text-err hover:bg-err/10 border border-err/30',
};

const SIZE: Record<BtnSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-sm',
  md: 'h-9 px-4 text-sm gap-2 rounded-md',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: BtnSize;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'surface', size = 'md', className = '', children, ...rest }, ref) => (
    <button
      ref={ref}
      className={`inline-flex items-center justify-center font-medium
        transition-[transform,background-color,color,box-shadow] duration-150 ease-out-quart
        hover:-translate-y-px active:translate-y-0 active:scale-[0.97]
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-olive-500/40 focus-visible:ring-offset-1 focus-visible:ring-offset-cream
        disabled:opacity-40 disabled:pointer-events-none disabled:translate-y-0 cursor-pointer select-none
        ${BTN[variant]} ${SIZE[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  ),
);
Button.displayName = 'Button';

export function IconButton({
  label,
  className = '',
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted
        transition-colors duration-150 hover:bg-surface-100 hover:text-ink cursor-pointer
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-olive-500/40 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function StatusDot({ tone, pulse }: { tone: 'ok' | 'warn' | 'err' | 'muted'; pulse?: boolean }) {
  const c = { ok: 'bg-ok', warn: 'bg-warn', err: 'bg-err', muted: 'bg-surface-300' }[tone];
  return <span className={`status-dot ${c} ${pulse ? 'animate-pulse-dot' : ''}`} />;
}

export function Pill({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: 'neutral' | 'olive' | 'terra' | 'warn';
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: 'bg-surface-100 text-muted border-rule',
    olive: 'bg-olive-50 text-olive-700 border-olive-200',
    terra: 'bg-terra-50 text-terra-600 border-terra-200',
    warn: 'bg-[#F7EFD9] text-[#8a6d2a] border-[#e7d4a3]',
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-2xs font-semibold ${tones} ${className}`}>
      {children}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  children,
  size = 'md',
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  labelledBy?: string;
}) {
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-6xl' }[size];
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <div className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            className={`relative w-full ${w} max-h-[88vh] overflow-hidden rounded-lg border border-rule bg-paper shadow-pop`}
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ModalHeader({
  title,
  subtitle,
  onClose,
  id,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  id?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-rule px-6 py-4">
      <div>
        <h2 id={id} className="text-lg font-semibold text-ink">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      <IconButton label="Close" onClick={onClose}>
        <X size={16} />
      </IconButton>
    </div>
  );
}
