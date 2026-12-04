import type {
  Exercise, ExerciseInput, ExerciseLog, ExerciseLogInput, HistoryEntry,
  TrainingCycle, TrainingCycleInput, WorkoutSession, WorkoutSessionInput,
} from './types';

const AUTH_KEY = 'fittracker.auth';
export const LOGGED_OUT = 'fittracker:logged-out';

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export const isLoggedIn = () => sessionStorage.getItem(AUTH_KEY) !== null;

export function logout() {
  sessionStorage.removeItem(AUTH_KEY);
  if ('caches' in window) void caches.delete('api');
  window.dispatchEvent(new Event(LOGGED_OUT));
}

async function send(path: string, auth: string, init: RequestInit = {}) {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      ...init,
      credentials: 'omit',
      headers: { Authorization: auth, ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection.');
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const details = body?.errors?.length ? `: ${body.errors.join(', ')}` : '';
    throw new ApiError(response.status, (body?.message ?? `Request failed (${response.status})`) + details);
  }
  return response;
}

async function request<T>(method: string, path: string, body?: unknown, init: RequestInit = {}): Promise<T> {
  try {
    const response = await send(path, sessionStorage.getItem(AUTH_KEY) ?? '', {
      ...init,
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return response.status === 204 ? (undefined as T) : await response.json();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) logout();
    throw error;
  }
}

export async function login(username: string, password: string) {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  const auth = `Basic ${btoa(String.fromCharCode(...bytes))}`;
  await send('/exercises', auth, { cache: 'no-store' });
  sessionStorage.setItem(AUTH_KEY, auth);
}

export const api = {
  cycles: () => request<TrainingCycle[]>('GET', '/cycles'),
  cycle: (id: number) => request<TrainingCycle>('GET', `/cycles/${id}`),
  createCycle: (body: TrainingCycleInput) => request<TrainingCycle>('POST', '/cycles', body),
  copyCycle: (startDate: string) => request<TrainingCycle>('POST', '/cycles/copy', { startDate }),
  updateCycle: (id: number, body: TrainingCycleInput) => request<TrainingCycle>('PUT', `/cycles/${id}`, body),
  endCycle: (id: number) => request<TrainingCycle>('PATCH', `/cycles/${id}/end`),
  deleteCycle: (id: number) => request<void>('DELETE', `/cycles/${id}`),

  sessions: (cycleId: number) => request<WorkoutSession[]>('GET', `/sessions?cycleId=${cycleId}`),
  session: (id: number) => request<WorkoutSession>('GET', `/sessions/${id}`),
  createSession: (body: WorkoutSessionInput) => request<WorkoutSession>('POST', '/sessions', body),
  updateSession: (id: number, body: WorkoutSessionInput) =>
    request<WorkoutSession>('PUT', `/sessions/${id}`, body, { keepalive: true }),
  deleteSession: (id: number) => request<void>('DELETE', `/sessions/${id}`),

  addLog: (sessionId: number, body: ExerciseLogInput) =>
    request<ExerciseLog>('POST', `/sessions/${sessionId}/logs`, body),
  updateLog: (id: number, body: ExerciseLogInput) =>
    request<ExerciseLog>('PUT', `/logs/${id}`, body, { keepalive: true }),
  deleteLog: (id: number) => request<void>('DELETE', `/logs/${id}`),

  exercises: () => request<Exercise[]>('GET', '/exercises'),
  createExercise: (body: ExerciseInput) => request<Exercise>('POST', '/exercises', body),
  updateExercise: (id: number, body: ExerciseInput) => request<Exercise>('PUT', `/exercises/${id}`, body),
  deleteExercise: (id: number) => request<void>('DELETE', `/exercises/${id}`),
  history: (id: number, to?: string) =>
    request<HistoryEntry[]>('GET', `/exercises/${id}/history${to ? `?to=${to}` : ''}`),

  exportAll: () => request<unknown>('GET', '/export', undefined, { cache: 'no-store' }),
};
