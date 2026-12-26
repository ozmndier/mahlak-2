import React, { useCallback, useState } from 'react';
import {
  Shirt, Smartphone, Flower2, CakeSlice, Armchair, Gem, Gift,
  BookOpen, Dumbbell, Palette, LayoutGrid, Store as StoreIcon,
} from 'lucide-react';

interface LiquidButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'glass' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const LiquidButton: React.FC<LiquidButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  onClick,
  children,
  disabled,
  type = 'button',
  ...rest
}) => {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; size: number }[]>([]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const d = Math.max(rect.width, rect.height);
      const id = Date.now() + Math.random();
      setRipples((prev) => [
        ...prev.slice(-2),
        { id, x: e.clientX - rect.left - d / 2, y: e.clientY - rect.top - d / 2, size: d },
      ]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 600);
      onClick?.(e);
    },
    [disabled, onClick]
  );

  const variantClasses: Record<string, string> = {
    primary:
      'bg-[#0F4C3A] text-white hover:bg-[#0B3B2D] shadow-[0_6px_18px_-6px_rgba(15,76,58,0.45)] border border-[#0F4C3A]',
    secondary:
      'bg-[#F0ECE1] text-[#1A1E1C] hover:bg-[#E7E1D2] border border-[#0F4C3A]/10',
    glass:
      'bg-white/75 backdrop-blur-md text-[#1A1E1C] hover:bg-white/95 border border-[#0F4C3A]/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_14px_-6px_rgba(15,76,58,0.12)]',
    ghost:
      'bg-transparent text-[#1A1E1C] hover:bg-[#0F4C3A]/6 border border-transparent',
    danger:
      'bg-[#9B2C2C] text-white hover:bg-[#7F1D1D] border border-[#9B2C2C]',
  };

  const sizeClasses: Record<string, string> = {
    sm: 'px-3.5 py-2 text-xs min-h-[36px] rounded-xl',
    md: 'px-5 py-2.5 text-sm min-h-[42px] rounded-2xl',
    lg: 'px-7 py-3.5 text-sm min-h-[48px] rounded-2xl',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      className={`liquid-btn inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className={`liquid-ripple-wave ${variant === 'glass' || variant === 'ghost' || variant === 'secondary' ? 'liquid-ripple-dark' : ''}`}
          style={{ left: r.x, top: r.y, width: r.size, height: r.size }}
          aria-hidden="true"
        />
      ))}
      <span className="relative z-[2] inline-flex items-center justify-center gap-2">{children}</span>
    </button>
  );
};

interface GlassImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const GlassImage: React.FC<GlassImageProps> = ({ src, alt, className = '', fallbackTitle }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EAF2EF] via-[#F0ECE1] to-[#F7F6F2] text-[#0F4C3A]/70 ${className}`}
        role="img"
        aria-label={alt}
      >
        <StoreIcon className="w-8 h-8 mb-2 stroke-[1.5]" />
        {fallbackTitle && <span className="text-xs font-medium px-3 text-center line-clamp-1">{fallbackTitle}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const CategoryIcon: React.FC<{ name?: string; className?: string }> = ({ name, className = 'w-5 h-5' }) => {
  switch (name) {
    case 'Shirt': return <Shirt className={className} />;
    case 'Smartphone': return <Smartphone className={className} />;
    case 'Flower2': return <Flower2 className={className} />;
    case 'CakeSlice': return <CakeSlice className={className} />;
    case 'Armchair': return <Armchair className={className} />;
    case 'Gem': return <Gem className={className} />;
    case 'Gift': return <Gift className={className} />;
    case 'BookOpen': return <BookOpen className={className} />;
    case 'Dumbbell': return <Dumbbell className={className} />;
    case 'Palette': return <Palette className={className} />;
    default: return <LayoutGrid className={className} />;
  }
};

export const MahlakLogo: React.FC<{ lang: 'ar' | 'en'; compact?: boolean }> = ({ lang, compact = false }) => (
  <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
    <svg width={compact ? 26 : 30} height={compact ? 26 : 30} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#0F4C3A" />
      <path d="M11 29V18.5C11 13.529 15.029 9.5 20 9.5C24.971 9.5 29 13.529 29 18.5V29" stroke="#F7F6F2" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M15.2 29V19.4C15.2 16.749 17.349 14.6 20 14.6C22.651 14.6 24.8 16.749 24.8 19.4V29" stroke="#B59454" strokeWidth="1.9" strokeLinecap="round" />
      <line x1="9" y1="29" x2="31" y2="29" stroke="#F7F6F2" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
    <span className="font-bold tracking-tight text-[#0F4C3A] text-lg">
      {lang === 'ar' ? 'محلّك' : 'MAHLAK'}
    </span>
  </span>
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="glass-panel rounded-3xl px-6 py-14 text-center flex flex-col items-center justify-center max-w-xl mx-auto">
    <div className="w-14 h-14 rounded-2xl bg-[#EAF2EF] text-[#0F4C3A] flex items-center justify-center mb-4">
      {icon}
    </div>
    <h3 className="text-lg font-semibold text-[#1A1E1C] mb-1.5">{title}</h3>
    <p className="text-sm text-[#5B645F] max-w-md leading-relaxed mb-5">{description}</p>
    {action}
  </div>
);

export const SkeletonCard: React.FC = () => (
  <div className="glass-card rounded-3xl p-3 animate-pulse">
    <div className="aspect-[4/3] w-full rounded-2xl bg-[#EAE6DC]" />
    <div className="mt-3 h-3 w-1/3 rounded bg-[#EAE6DC]" />
    <div className="mt-2 h-4 w-3/4 rounded bg-[#E0DBD0]" />
    <div className="mt-3 h-4 w-1/4 rounded bg-[#EAE6DC]" />
  </div>
);
