/// <reference types="bun" />

import { describe, expect, test } from 'bun:test';
import {
  DEFAULT_DAILY_LIMIT,
  DEFAULT_MINUTE_LIMIT,
  nextPacificDayStart,
  parseDailyLimit,
  startOfPacificDay,
  summarizeAIUsage,
} from '../lib/aiQuota';

describe('limites do plano gratuito do Gemini', () => {
  test('usa 250 perguntas por dia como limite padrão', () => {
    expect(DEFAULT_DAILY_LIMIT).toBe(250);
  });

  test('usa 10 perguntas por minuto como limite padrão', () => {
    expect(DEFAULT_MINUTE_LIMIT).toBe(10);
  });

  test('rejeita limites diários inválidos sem zerar o acompanhamento', () => {
    expect(parseDailyLimit(0)).toBe(250);
    expect(parseDailyLimit(-1)).toBe(250);
    expect(parseDailyLimit(Number.NaN)).toBe(250);
    expect(parseDailyLimit(100)).toBe(100);
  });
});

describe('resumo de uso da IA', () => {
  test('separa adaPNCP, Cortana PEN, falhas, último minuto e recusa por limite', () => {
    const now = new Date('2026-12-16T12:00:00.000Z');
    const rows = [
      { dominio: 'PNCP', success: true, created_at: '2026-12-16T11:59:30.000Z', error_message: null },
      { dominio: 'PNCP', success: false, created_at: '2026-12-16T11:50:00.000Z', error_message: '429: quota atingida' },
      { dominio: 'PEN', success: true, created_at: '2026-12-16T11:40:00.000Z', error_message: null },
    ];

    const summary = summarizeAIUsage(rows, now);
    expect(summary.total).toBe(3);
    expect(summary.pncp).toBe(2);
    expect(summary.pen).toBe(1);
    expect(summary.failures).toBe(1);
    expect(summary.lastMinute).toBe(1);
    expect(summary.limitHit).toBe(true);
  });

  test('não marca uma recusa por limite quando não houve erro de cota', () => {
    const summary = summarizeAIUsage([
      { dominio: 'PNCP', success: false, created_at: '2026-12-16T11:50:00.000Z', error_message: 'Falha de rede' },
    ], new Date('2026-12-16T12:00:00.000Z'));

    expect(summary.limitHit).toBe(false);
  });
});

describe('renovação no fuso do Pacífico', () => {
  test('calcula a meia-noite do Pacífico durante o horário padrão', () => {
    const now = new Date('2026-12-16T12:00:00.000Z');
    expect(startOfPacificDay(now).toISOString()).toBe('2026-12-16T08:00:00.000Z');
    expect(nextPacificDayStart(now).toISOString()).toBe('2026-12-17T08:00:00.000Z');
  });

  test('respeita a mudança de horário de verão na renovação diária', () => {
    const now = new Date('2026-03-08T09:00:00.000Z');
    expect(startOfPacificDay(now).toISOString()).toBe('2026-03-08T08:00:00.000Z');
    expect(nextPacificDayStart(now).toISOString()).toBe('2026-03-09T07:00:00.000Z');
  });
});
