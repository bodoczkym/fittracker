import { describe, expect, it } from 'vitest';
import { dayBefore, nextWorkout, parseRpe } from './training';
import type { WorkoutDay } from './types';

const day = (id: number, dayNumber: number): WorkoutDay =>
  ({ id, dayNumber, name: null, notes: null, plannedExercises: [] });
const cycle = { numberOfMicrocycles: 2, workoutDays: [day(20, 2), day(10, 1)] };

describe('nextWorkout', () => {
  it('starts with the first day', () => {
    expect(nextWorkout(cycle, [])).toMatchObject({ day: { id: 10 }, microcycleNumber: 1 });
  });

  it('moves to the next day, then to the next microcycle', () => {
    const first = { workoutDayId: 10, microcycleNumber: 1 };
    expect(nextWorkout(cycle, [first])).toMatchObject({ day: { id: 20 }, microcycleNumber: 1 });
    expect(nextWorkout(cycle, [{ workoutDayId: 20, microcycleNumber: 1 }, first]))
      .toMatchObject({ day: { id: 10 }, microcycleNumber: 2 });
  });

  it('returns null when the cycle is complete or has no days', () => {
    expect(nextWorkout(cycle, [{ workoutDayId: 20, microcycleNumber: 2 }])).toBeNull();
    expect(nextWorkout({ numberOfMicrocycles: 6, workoutDays: [] }, [])).toBeNull();
  });
});

describe('parseRpe', () => {
  it('accepts a decimal comma and an empty value', () => {
    expect(parseRpe('8,5')).toBe(8.5);
    expect(parseRpe(' ')).toBeNull();
  });

  it('rejects anything that is not an RPE', () => {
    expect(() => parseRpe('hard')).toThrow();
    expect(() => parseRpe('85')).toThrow();
  });
});

it('dayBefore crosses month boundaries', () => {
  expect(dayBefore('2026-03-01')).toBe('2026-02-28');
});
