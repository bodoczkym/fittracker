import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { ErrorMessage, ExercisePicker, Field, Loading } from '../components';
import { useAction, useLoad } from '../hooks';
import { orNull, parseRpe, today } from '../training';
import type { TrainingCycle, TrainingCycleInput } from '../types';

interface ExerciseDraft {
  key: number;
  exerciseId: number | null;
  sets: string;
  repRange: string;
  restPeriod: string;
  targetRpe: string;
  notes: string;
}

interface DayDraft {
  dayNumber: number;
  name: string;
  notes: string;
  exercises: ExerciseDraft[];
}

interface Draft {
  cycleNumber: string;
  numberOfMicrocycles: string;
  startDate: string;
  notes: string;
  days: DayDraft[];
}

let nextKey = 0;

const emptyExercise = (): ExerciseDraft =>
  ({ key: nextKey++, exerciseId: null, sets: '3', repRange: '', restPeriod: '', targetRpe: '', notes: '' });

const emptyDay = (dayNumber: number): DayDraft => ({ dayNumber, name: '', notes: '', exercises: [] });

const newDraft = (cycles: TrainingCycle[]): Draft => ({
  cycleNumber: String(Math.max(0, ...cycles.map((c) => c.cycleNumber)) + 1),
  numberOfMicrocycles: '6',
  startDate: today(),
  notes: '',
  days: [1, 2, 3, 4].map(emptyDay),
});

const toDraft = (cycle: TrainingCycle): Draft => ({
  cycleNumber: String(cycle.cycleNumber),
  numberOfMicrocycles: String(cycle.numberOfMicrocycles),
  startDate: cycle.startDate,
  notes: cycle.notes ?? '',
  days: cycle.workoutDays.map((d) => ({
    dayNumber: d.dayNumber,
    name: d.name ?? '',
    notes: d.notes ?? '',
    exercises: d.plannedExercises.map((p) => ({
      key: nextKey++,
      exerciseId: p.exercise.id,
      sets: String(p.sets ?? ''),
      repRange: p.repRange ?? '',
      restPeriod: p.restPeriod ?? '',
      targetRpe: p.targetRpe?.toString() ?? '',
      notes: p.notes ?? '',
    })),
  })),
});

const toInput = (draft: Draft): TrainingCycleInput => ({
  cycleNumber: Number(draft.cycleNumber),
  numberOfMicrocycles: Number(draft.numberOfMicrocycles),
  startDate: draft.startDate,
  notes: orNull(draft.notes),
  workoutDays: draft.days.map((d) => ({
    dayNumber: d.dayNumber,
    name: orNull(d.name),
    notes: orNull(d.notes),
    plannedExercises: d.exercises.map((e, index) => {
      if (e.exerciseId === null) throw new Error(`Choose an exercise in day ${d.dayNumber}`);
      return {
        exerciseId: e.exerciseId,
        orderIndex: index + 1,
        sets: Number(e.sets),
        repRange: e.repRange.trim(),
        restPeriod: e.restPeriod.trim(),
        targetRpe: parseRpe(e.targetRpe),
        notes: orNull(e.notes),
      };
    }),
  })),
});

export function CycleFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, setData } = useLoad(
    () => Promise.all([api.cycles(), api.exercises(), id ? api.sessions(Number(id)) : []]), [id]);
  const [draft, setDraft] = useState<Draft>();
  const action = useAction();
  const existing = data?.[0].find((c) => c.id === Number(id));

  useEffect(() => {
    if (data && !draft) setDraft(existing ? toDraft(existing) : newDraft(data[0]));
  }, [data, draft, existing]);

  if (!data || !draft) return <Loading error={error} />;
  if (id && !existing) return <ErrorMessage>Cycle not found</ErrorMessage>;
  const [cycles, exercises, sessions] = data;
  const active = cycles.find((c) => !c.endDate);

  const update = (changes: Partial<Draft>) => setDraft((d) => d && { ...d, ...changes });
  const updateDay = (dayNumber: number, change: (day: DayDraft) => Partial<DayDraft>) =>
    setDraft((d) => d && {
      ...d,
      days: d.days.map((day) => (day.dayNumber === dayNumber ? { ...day, ...change(day) } : day)),
    });

  function removeDay(dayNumber: number) {
    const dayId = existing?.workoutDays.find((d) => d.dayNumber === dayNumber)?.id;
    const logged = sessions.filter((s) => s.workoutDayId === dayId).length;
    if (logged > 0 && !confirm(`Saving will also delete the ${logged} workouts logged for day ${dayNumber}. Remove it?`)) return;
    setDraft((d) => d && { ...d, days: d.days.filter((day) => day.dayNumber !== dayNumber) });
  }

  function submit(current: Draft) {
    if (!existing && active && !confirm(`Creating this cycle ends cycle ${active.cycleNumber}. Continue?`)) return;
    void action.run(async () => {
      const input = toInput(current);
      const saved = existing ? await api.updateCycle(existing.id, input) : await api.createCycle(input);
      navigate(`/cycles/${saved.id}`, { replace: true });
    });
  }

  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); submit(draft); }}>
      <h1>{existing ? `Edit cycle ${existing.cycleNumber}` : 'New cycle'}</h1>
      <div className="grid">
        <Field label="Cycle number">
          <input required type="number" min="1" value={draft.cycleNumber}
            onChange={(e) => update({ cycleNumber: e.target.value })} />
        </Field>
        <Field label="Microcycles">
          <input required type="number" min="1" max="52" value={draft.numberOfMicrocycles}
            onChange={(e) => update({ numberOfMicrocycles: e.target.value })} />
        </Field>
        <Field label="Start date">
          <input required type="date" value={draft.startDate} onChange={(e) => update({ startDate: e.target.value })} />
        </Field>
      </div>
      <Field label="Notes">
        <input maxLength={255} value={draft.notes} onChange={(e) => update({ notes: e.target.value })} />
      </Field>

      {draft.days.map(({ dayNumber, name, notes, exercises: planned }) => (
        <section className="card stack" key={dayNumber}>
          <div className="row spread">
            <h2>Day {dayNumber}</h2>
            <button type="button" className="quiet" onClick={() => removeDay(dayNumber)}>Remove day</button>
          </div>
          <div className="grid">
            <Field label="Name">
              <input maxLength={255} value={name} onChange={(e) => updateDay(dayNumber, () => ({ name: e.target.value }))} />
            </Field>
            <Field label="Notes">
              <input maxLength={255} value={notes} onChange={(e) => updateDay(dayNumber, () => ({ notes: e.target.value }))} />
            </Field>
          </div>
          {planned.map((exercise, index) => {
            const set = (changes: Partial<ExerciseDraft>) => updateDay(dayNumber, (day) => ({
              exercises: day.exercises.map((e) => (e.key === exercise.key ? { ...e, ...changes } : e)),
            }));
            const moveUp = () => updateDay(dayNumber, (day) => {
              const list = [...day.exercises];
              [list[index - 1], list[index]] = [list[index], list[index - 1]];
              return { exercises: list };
            });
            const remove = () => updateDay(dayNumber, (day) => ({
              exercises: day.exercises.filter((e) => e.key !== exercise.key),
            }));
            return (
              <div className="planned stack" key={exercise.key}>
                <ExercisePicker exercises={exercises} value={exercise.exerciseId}
                  onChange={(exerciseId) => set({ exerciseId })}
                  onCreated={(created) => setData((d) => d && [d[0], [...d[1], created], d[2]])} />
                <div className="grid">
                  <Field label="Sets">
                    <input required type="number" min="1" value={exercise.sets} onChange={(e) => set({ sets: e.target.value })} />
                  </Field>
                  <Field label="Reps">
                    <input required maxLength={255} placeholder="6-8" value={exercise.repRange}
                      onChange={(e) => set({ repRange: e.target.value })} />
                  </Field>
                  <Field label="Rest">
                    <input maxLength={255} placeholder="2-3 min" value={exercise.restPeriod}
                      onChange={(e) => set({ restPeriod: e.target.value })} />
                  </Field>
                  <Field label="Target RPE">
                    <input inputMode="decimal" value={exercise.targetRpe} onChange={(e) => set({ targetRpe: e.target.value })} />
                  </Field>
                </div>
                <Field label="Exercise notes">
                  <input maxLength={1000} placeholder="Machine settings, grip" value={exercise.notes}
                    onChange={(e) => set({ notes: e.target.value })} />
                </Field>
                <div className="row">
                  <button type="button" className="quiet" disabled={index === 0} onClick={moveUp}>Move up</button>
                  <button type="button" className="quiet" onClick={remove}>Remove</button>
                </div>
              </div>
            );
          })}
          <button type="button"
            onClick={() => updateDay(dayNumber, (day) => ({ exercises: [...day.exercises, emptyExercise()] }))}>
            Add exercise
          </button>
        </section>
      ))}

      <button type="button" onClick={() => update({
        days: [...draft.days, emptyDay(Math.max(0, ...draft.days.map((d) => d.dayNumber)) + 1)],
      })}>Add day</button>
      <ErrorMessage>{action.error}</ErrorMessage>
      <div className="row">
        <button className="primary" disabled={action.busy}>Save cycle</button>
        <button type="button" onClick={() => navigate(-1)}>Cancel</button>
      </div>
    </form>
  );
}
