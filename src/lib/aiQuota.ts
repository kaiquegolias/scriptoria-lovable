// Google's free tier resets daily at midnight Pacific Time.
export function startOfPacificDay(now = new Date()): Date {
  const la = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  const diff = now.getTime() - la.getTime();
  const start = new Date(la);
  start.setHours(0, 0, 0, 0);
  return new Date(start.getTime() + diff);
}
export const DEFAULT_DAILY_LIMIT = 250; // gemini-2.5-flash free tier (requests/day)
export const DEFAULT_MINUTE_LIMIT = 10; // requests/minute
