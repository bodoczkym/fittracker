import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { ErrorMessage, ExercisePicker, Field, Loading } from '../components';
import { useAction, useAutosave, useLoad } from '../hooks';
import { dayBefore, dayLabel, orNull, parseRpe } from '../training';
import type { ExerciseLog, WorkoutSession } from '../types';

interface LogDraft {
  actualPerformance: string;
  actualRpe: string;
  notes: string;
}

const draftKey = (logId: number) => `fittracker.draft.${logId}`;

function storedDraft(logId: number): LogDraft | null {
  const stored = localStorage.getItem(draftKey(logId));
  return stored ? JSON.parse(stored) : null;
}

function SaveStatus({ status, error, retry }: ReturnType<typeof useAutosave>) {
  if (status === 'error') {
    return <p className="error" role="alert">Not saved: {error} <button type="button" onClick={retry}>Retry</button></p>;
  }
  return status === 'saving' ? <span className="muted" role="status">Saving...</span> : null;
}

function LogCard({ log, sessionDate, onDeleted }: { log: ExerciseLog; sessionDate: string; onDeleted: () => void }) {
  const [initial] = useState<LogDraft>(() => ({
    actualPerformance: log.actualPerformance ?? '',
    actualRpe: log.actualRpe?.toString() ?? '',
    notes: log.notes ?? '',
  }));
  const [draft, setDraft] = useState<LogDraft>(() => storedDraft(log.id) ?? initial);
  const action = useAction();
  const { data: history } = useLoad(
    () => api.history(log.exercise.id, dayBefore(sessionDate)), [log.exercise.id, sessionDate]);
  const previous = history?.find((h) => h.actualPerformance);

  const autosave = useAutosave(draft, initial, async (value) => {
    await api.updateLog(log.id, {
      exerciseId: log.exercise.id,
      planned: log.planned,
      orderIndex: log.orderIndex,
      sets: log.sets,
      repRange: log.repRange,
      restPeriod: log.restPeriod,
      targetRpe: log.targetRpe,
      actualPerformance: orNull(value.actualPerformance),
      actualRpe: parseRpe(value.actualRpe),
      notes: orNull(value.notes),
    });
    if (localStorage.getItem(draftKey(log.id)) === JSON.stringify(value)) localStorage.removeItem(draftKey(log.id));
  });

  function change(changes: Partial<LogDraft>) {
    const next = { ...draft, ...changes };
    localStorage.setItem(draftKey(log.id), JSON.stringify(next));
    setDraft(next);
  }

  function remove() {
    if (!confirm(`Remove ${log.exercise.name} from this workout?`)) return;
    void action.run(async () => {
      await api.deleteLog(log.id);
      localStorage.removeItem(draftKey(log.id));
      onDeleted();
    });
  }

  const target = [
    log.sets && `${log.sets} x ${log.repRange ?? '?'}`,
    log.targetRpe != null && `RPE ${log.targetRpe}`,
    log.restPeriod && `rest ${log.restPeriod}`,
  ].filter(Boolean).join(', ');

  return (
    <section className="card stack">
      <div className="row spread">
        <h2><Link to={`/exercises/${log.exercise.id}`}>{log.exercise.name}</Link></h2>
        {!log.planned && <button className="quiet" disabled={action.busy} onClick={remove}>Remove</button>}
      </div>
      {target && <p className="muted">{target}</p>}
      {previous && (
        <p>
          Last: <strong>{previous.actualPerformance}</strong>
          {previous.actualRpe != null && ` @${previous.actualRpe}`} <span className="muted">{previous.sessionDate}</span>
        </p>
      )}
      <div className="performance">
        <Field label="Performance">
          <input maxLength={500} placeholder="80*6,6,5" autoCapitalize="none" autoComplete="off"
            value={draft.actualPerformance} onChange={(e) => change({ actualPerformance: e.target.value })} />
        </Field>
        <Field label="RPE">
          <input inputMode="decimal" autoComplete="off" value={draft.actualRpe}
            onChange={(e) => change({ actualRpe: e.target.value })} />
        </Field>
      </div>
      <Field label="Notes">
        <input maxLength={1000} value={draft.notes} onChange={(e) => change({ notes: e.target.value })} />
      </Field>
      <ErrorMessage>{action.error}</ErrorMessage>
      <SaveStatus {...autosave} />
    </section>
  );
}

function SessionDetails({ session, onDateChange }: { session: WorkoutSession; onDateChange: (date: string) => void }) {
  const [initial] = useState({ date: session.date, location: session.location ?? '', notes: session.notes ?? '' });
  const [draft, setDraft] = useState(initial);
  const autosave = useAutosave(draft, initial, async (value) => {
    if (!value.date) throw new Error('Date is required');
    await api.updateSession(session.id, {
      workoutDayId: session.workoutDayId,
      microcycleNumber: session.microcycleNumber,
      date: value.date,
      location: orNull(value.location),
      notes: orNull(value.notes),
    });
    onDateChange(value.date);
  });

  return (
    <div className="stack">
      <div className="grid">
        <Field label="Date">
          <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
        </Field>
        <Field label="Gym">
          <input maxLength={255} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
        </Field>
      </div>
      <Field label="Workout notes">
        <input maxLength={255} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
      </Field>
      <SaveStatus {...autosave} />
    </div>
  );
}

export function SessionPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data, error, setData } = useLoad(
    () => Promise.all([api.session(id), api.exercises(), api.cycles()]), [id]);
  const [adding, setAdding] = useState(false);
  const action = useAction();

  if (!data) return <Loading error={error} />;
  const [session, exercises, cycles] = data;
  const cycle = cycles.find((c) => c.workoutDays.some((d) => d.id === session.workoutDayId));
  const day = cycle?.workoutDays.find((d) => d.id === session.workoutDayId);
  const setSession = (change: (s: WorkoutSession) => WorkoutSession) =>
    setData((d) => d && [change(d[0]), d[1], d[2]]);

  const addExercise = (exerciseId: number) => action.run(async () => {
    const log = await api.addLog(id, {
      exerciseId,
      planned: false,
      orderIndex: Math.max(0, ...session.exerciseLogs.map((l) => l.orderIndex)) + 1,
      sets: null,
      repRange: null,
      restPeriod: null,
      targetRpe: null,
      actualPerformance: null,
      actualRpe: null,
      notes: null,
    });
    setSession((s) => ({ ...s, exerciseLogs: [...s.exerciseLogs, log] }));
    setAdding(false);
  });

  function deleteWorkout() {
    if (!confirm('Delete this workout and everything logged in it? This cannot be undone.')) return;
    void action.run(async () => {
      await api.deleteSession(id);
      navigate('/', { replace: true });
    });
  }

  return (
    <>
      <h1>{day ? dayLabel(day) : 'Workout'}</h1>
      <p className="muted">
        {cycle && <Link to={`/cycles/${cycle.id}`}>Cycle {cycle.cycleNumber}</Link>}, microcycle {session.microcycleNumber}
      </p>
      <SessionDetails key={id} session={session} onDateChange={(date) => setSession((s) => ({ ...s, date }))} />
      {session.exerciseLogs.map((log) => (
        <LogCard key={log.id} log={log} sessionDate={session.date}
          onDeleted={() => setSession((s) => ({ ...s, exerciseLogs: s.exerciseLogs.filter((l) => l.id !== log.id) }))} />
      ))}
      <ErrorMessage>{action.error}</ErrorMessage>
      {adding && (
        <ExercisePicker exercises={exercises} value={null} onChange={addExercise}
          onCreated={(created) => setData((d) => d && [d[0], [...d[1], created], d[2]])} />
      )}
      <div className="row">
        <button onClick={() => setAdding(!adding)}>{adding ? 'Cancel' : 'Add exercise'}</button>
        <button className="danger" disabled={action.busy} onClick={deleteWorkout}>Delete workout</button>
      </div>
    </>
  );
}
