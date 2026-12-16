import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

interface StatCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: React.ReactNode;
  color?: string;
  loading?: boolean;
}

const colorMap: Record<string, { icon: string; line: string }> = {
  primary: { icon: 'bg-primary/10 text-primary', line: 'bg-primary' },
  success: { icon: 'bg-success/10 text-success', line: 'bg-success' },
  warning: { icon: 'bg-warning/10 text-warning', line: 'bg-warning' },
  error: { icon: 'bg-destructive/10 text-destructive', line: 'bg-destructive' },
  info: { icon: 'bg-primary/10 text-primary', line: 'bg-primary' },
  pncp: { icon: 'bg-estruturante-pncp/10 text-estruturante-pncp', line: 'bg-estruturante-pncp' },
  pen: { icon: 'bg-estruturante-pen/10 text-estruturante-pen', line: 'bg-estruturante-pen' },
};

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  description,
  icon,
  color = 'primary',
  loading = false,
}) => {
  const tone = colorMap[color] || colorMap.primary;

  return (
    <div className="group relative h-full overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lg">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
          {loading ? (
            <Skeleton className="mt-3 h-9 w-20" />
          ) : (
            <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums lg:text-4xl">{value}</p>
          )}
        </div>
        <div className={`shrink-0 rounded-xl p-2.5 ${tone.icon}`}>
          {icon}
        </div>
      </div>
      <div className="mt-3 min-h-4">
        {loading ? <Skeleton className="h-3 w-32" /> : description && (
          <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      <div className={`absolute inset-x-0 bottom-0 h-0.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${tone.line}`} />
    </div>
  );
};

export default StatCard;
