import type { ReactNode } from 'react';
import { StatStrip } from '@/components/common/game-ui';

// @lat: [[operator-dashboard#Web client#Components#Domain desk layout]]
export interface DomainStat {
  readonly label: string;
  readonly value: ReactNode;
}

/** Shared layout for a Farm Office domain desk: title, stats, actions, body. */
export function DomainDesk({
  title,
  subtitle,
  stats,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  stats?: readonly DomainStat[];
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="space-y-2" aria-label={title}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          {subtitle === undefined ? null : (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        {actions === undefined ? null : (
          <div className="flex flex-wrap gap-1">{actions}</div>
        )}
      </header>
      {stats === undefined || stats.length === 0 ? null : (
        <StatStrip items={stats} />
      )}
      {children}
    </section>
  );
}
