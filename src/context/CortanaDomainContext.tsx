import React, { createContext, useContext } from 'react';

export type CortanaDomain = 'PEN' | 'PNCP';

export interface AgentIdentity {
  name: string;
  short: string;
  tagline: string;
  greeting: string;
  motto: string;
  traits: string[];
  /** Tailwind class strings — kept literal so Tailwind compiles them */
  gradient: string;      // bg-gradient-to-* stops
  soft: string;          // soft tinted background
  text: string;          // accent text
  border: string;        // accent border
  dot: string;           // solid accent
  focus: string;         // composer focus ring
  hoverCard: string;     // quick prompt hover
  heroBg: string;        // page hero background
  glow: string;          // blurred glow blob
}

export const DOMAIN_META: Record<CortanaDomain, AgentIdentity> = {
  PEN: {
    name: 'Cortana PEN',
    short: 'Cortana',
    tagline: 'Especialista no Processo Eletrônico Nacional',
    greeting: 'Oi! Eu sou a Cortana',
    motto: 'Inteligência analítica e empática para o PEN',
    traits: ['Analítica', 'Empática', 'Ágil'],
    gradient: 'from-violet-600 via-fuchsia-500 to-indigo-600',
    soft: 'bg-violet-500/10',
    text: 'text-violet-600 dark:text-violet-300',
    border: 'border-violet-500/30',
    dot: 'bg-violet-500',
    focus: 'focus-within:border-violet-500/50 focus-within:ring-violet-500/20',
    hoverCard: 'hover:bg-violet-500/5 hover:border-violet-500/40',
    heroBg: 'from-violet-600/15 via-card to-indigo-500/10',
    glow: 'bg-fuchsia-500/20',
  },
  PNCP: {
    name: 'Agente de apoio ao PNCP (adaPNCP)',
    short: 'adaPNCP',
    tagline: 'Especialista no Portal Nacional de Contratações Públicas',
    greeting: 'Bom dia. Sou o adaPNCP',
    motto: 'Precisão milimétrica em contratações públicas',
    traits: ['Preciso', 'Normativo', 'Rigoroso'],
    gradient: 'from-emerald-600 via-teal-600 to-amber-500',
    soft: 'bg-emerald-500/10',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-500/30',
    dot: 'bg-emerald-600',
    focus: 'focus-within:border-emerald-500/50 focus-within:ring-emerald-500/20',
    hoverCard: 'hover:bg-emerald-500/5 hover:border-emerald-500/40',
    heroBg: 'from-emerald-600/15 via-card to-amber-500/10',
    glow: 'bg-amber-400/20',
  },
};

const Ctx = createContext<CortanaDomain>('PEN');

export const CortanaDomainProvider: React.FC<{ domain: CortanaDomain; children: React.ReactNode }> = ({ domain, children }) => (
  <Ctx.Provider value={domain}>{children}</Ctx.Provider>
);

export const useCortanaDomain = () => useContext(Ctx);
