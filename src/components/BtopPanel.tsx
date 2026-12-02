import { memo, type ReactNode } from 'react';

const ACCENT_MAP = {
  brand: 'border-brand/40 text-brand',
  cpu: 'border-btop-cpu/40 text-btop-cpu',
  mem: 'border-btop-mem/40 text-btop-mem',
  disk: 'border-btop-disk/40 text-btop-disk',
  net: 'border-btop-net/40 text-btop-net',
  temp: 'border-btop-temp/40 text-btop-temp',
  dim: 'border-btop-dim/40 text-btop-dim',
};

export type Accent = keyof typeof ACCENT_MAP;

interface BtopPanelProps {
  title?: ReactNode;
  titleRight?: ReactNode;
  titleActions?: ReactNode;
  children?: ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  accent?: Accent;
  fullHeight?: boolean;
}

const BtopPanel = memo(function BtopPanel({
  title,
  titleRight,
  titleActions,
  children,
  className = '',
  headerClassName = '',
  contentClassName = '',
  accent = 'brand',
  fullHeight = false,
}: BtopPanelProps) {
  const accentClass = ACCENT_MAP[accent];

  return (
    <div
      className={`border border-zinc-800 bg-zinc-950 ${fullHeight ? 'flex flex-col' : ''} ${className}`}
    >
      {title && (
        <div
          className={`flex items-center justify-between border-b border-zinc-800 bg-zinc-900/60 px-3 py-2 font-mono text-sm sm:py-1.5 sm:text-xs ${accentClass} ${headerClassName}`}
        >
          <span className="font-bold tracking-wide">{title}</span>
          <span className="flex items-center gap-2">
            {titleActions}
            {titleRight ? <span className="text-zinc-500">{titleRight}</span> : null}
          </span>
        </div>
      )}
      <div className={`${fullHeight ? 'flex-1' : ''} ${contentClassName}`}>
        {children}
      </div>
    </div>
  );
});

export default BtopPanel;
