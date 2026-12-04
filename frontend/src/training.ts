import type { TrainingCycle, WorkoutDay, WorkoutSession } from './types';

type SessionSlot = Pick<WorkoutSession, 'workoutDayId' | 'microcycleNumber'>;

export function nextWorkout(
  cycle: Pick<TrainingCycle, 'numberOfMicrocycles' | 'workoutDays'>,
  sessions: SessionSlot[],
): { day: WorkoutDay; microcycleNumber: number } | null {
  const days = [...cycle.workoutDays].sort((a, b) => a.dayNumber - b.dayNumber);
  if (days.length === 0) return null;
  const last = sessions.reduce(
    (max, s) => Math.max(max, (s.microcycleNumber - 1) * days.length + days.findIndex((d) => d.id === s.workoutDayId)),
    -1,
  );
  const microcycleNumber = Math.floor((last + 1) / days.length) + 1;
  if (microcycleNumber > cycle.numberOfMicrocycles) return null;
  return { day: days[(last + 1) % days.length], microcycleNumber };
}

export function parseRpe(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (normalized === '') return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0 || value > 10) throw new Error('RPE must be between 0 and 10');
  return value;
}

export function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const today = () => toIsoDate(new Date());

export function dayBefore(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return toIsoDate(new Date(year, month - 1, day - 1));
}

export const dayLabel = (day: Pick<WorkoutDay, 'dayNumber' | 'name'>) =>
  day.name ? `Day ${day.dayNumber}: ${day.name}` : `Day ${day.dayNumber}`;

export function categoryLabel(category: string): string {
  const text = category.toLowerCase().replaceAll('_', ' ');
  return text[0].toUpperCase() + text.slice(1);
}

export const orNull = (text: string) => text.trim() || null;
