import React from 'react';
import { Sparkles, Landmark } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CortanaDomain, DOMAIN_META } from '@/context/CortanaDomainContext';

const SIZES = { sm: 'w-9 h-9', md: 'w-11 h-11', lg: 'w-24 h-24' };
const ICON = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-11 w-11' };

/** Cortana = orbe luminoso redondo; adaPNCP = selo institucional facetado. */
const AgentAvatar: React.FC<{ domain: CortanaDomain; size?: keyof typeof SIZES; animated?: boolean }> = ({ domain, size = 'md', animated }) => {
  const m = DOMAIN_META[domain];
  if (domain === 'PEN') {
    return (
      <div className={cn('relative shrink-0', SIZES[size])}>
        {animated && <span className={cn('absolute inset-0 rounded-full bg-gradient-to-br opacity-60 blur-md animate-pulse', m.gradient)} />}
        <div className={cn('relative w-full h-full rounded-full bg-gradient-to-br flex items-center justify-center ring-2 ring-white/40 shadow-lg shadow-violet-500/30', m.gradient)}>
          <div className="absolute inset-[18%] rounded-full bg-white/15" />
          <Sparkles className={cn('relative text-white', ICON[size])} />
        </div>
      </div>
    );
  }
  return (
    <div className={cn('relative shrink-0', SIZES[size])}>
      {animated && <span className={cn('absolute inset-0 rounded-xl bg-gradient-to-br opacity-50 blur-md', m.gradient)} />}
      <div className={cn('relative w-full h-full rounded-xl rotate-45 bg-gradient-to-br shadow-lg shadow-emerald-600/30 border border-amber-300/60', m.gradient)} />
      <div className="absolute inset-0 flex items-center justify-center">
        <Landmark className={cn('text-white', ICON[size])} />
      </div>
    </div>
  );
};

export default AgentAvatar;
