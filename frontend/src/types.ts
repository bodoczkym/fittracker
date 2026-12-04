export const CATEGORIES = [
  'BENCH_PRESS', 'SQUAT', 'DEADLIFT', 'SINGLE_LEG_KNEE', 'SINGLE_LEG_HIP', 'HORIZONTAL_PULL',
  'VERTICAL_PULL', 'HORIZONTAL_PRESS', 'VERTICAL_PRESS', 'ACCESSORY_CHEST', 'ACCESSORY_SHOULDER',
  'ACCESSORY_BICEPS', 'ACCESSORY_TRICEPS', 'ACCESSORY_GLUTES', 'ACCESSORY_HAMSTRINGS',
  'ACCESSORY_QUADS', 'CORE', 'SHOULDER_HEALTH', 'HIP_HEALTH', 'WARMUP', 'FLEXIBILITY',
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface ExerciseInput {
  name: string;
  category: Category;
  description: string | null;
}

export interface Exercise extends ExerciseInput {
  id: number;
}

interface Prescription {
  orderIndex: number;
  sets: number | null;
  repRange: string | null;
  restPeriod: string | null;
  targetRpe: number | null;
  notes: string | null;
}

export interface PlannedExercise extends Prescription {
  id: number;
  exercise: Exercise;
}

export interface WorkoutDay {
  id: number;
  dayNumber: number;
  name: string | null;
  notes: string | null;
  plannedExercises: PlannedExercise[];
}

export interface TrainingCycle {
  id: number;
  cycleNumber: number;
  numberOfMicrocycles: number;
  startDate: string;
  endDate: string | null;
  notes: string | null;
  workoutDays: WorkoutDay[];
}

export interface TrainingCycleInput {
  cycleNumber: number;
  numberOfMicrocycles: number;
  startDate: string;
  notes: string | null;
  workoutDays: {
    dayNumber: number;
    name: string | null;
    notes: string | null;
    plannedExercises: (Prescription & { exerciseId: number })[];
  }[];
}

interface Performance {
  planned: boolean;
  actualPerformance: string | null;
  actualRpe: number | null;
}

export interface ExerciseLog extends Prescription, Performance {
  id: number;
  exercise: Exercise;
}

export type ExerciseLogInput = Prescription & Performance & { exerciseId: number };

export interface WorkoutSessionInput {
  workoutDayId: number;
  microcycleNumber: number;
  date: string;
  location: string | null;
  notes: string | null;
}

export interface WorkoutSession extends WorkoutSessionInput {
  id: number;
  exerciseLogs: ExerciseLog[];
}

export interface HistoryEntry {
  sessionDate: string;
  trainingCycleId: number;
  cycleNumber: number;
  microcycleNumber: number;
  actualPerformance: string | null;
  actualRpe: number | null;
  notes: string | null;
}
