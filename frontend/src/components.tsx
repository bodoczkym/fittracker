import { useState, type ReactNode } from 'react';
import { api } from './api';
import { useAction } from './hooks';
import { categoryLabel, orNull } from './training';
import { CATEGORIES, type Category, type Exercise, type ExerciseInput } from './types';

export function ErrorMessage({ children }: { children?: ReactNode }) {
  return children ? <p className="error" role="alert">{children}</p> : null;
}

export function Loading({ error }: { error?: string }) {
  return error ? <ErrorMessage>{error}</ErrorMessage> : <p className="muted">Loading...</p>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

export function ExerciseFields({ exercise, submitLabel, onSubmit, onCancel }: {
  exercise?: Exercise;
  submitLabel: string;
  onSubmit: (input: ExerciseInput) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(exercise?.name ?? '');
  const [category, setCategory] = useState<Category>(exercise?.category ?? 'BENCH_PRESS');
  const [description, setDescription] = useState(exercise?.description ?? '');
  const { busy, error, run } = useAction();

  return (
    <div className="card stack">
      <Field label="Name">
        <input value={name} maxLength={255} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Category">
        <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
        </select>
      </Field>
      <Field label="Description">
        <input value={description} maxLength={255} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <ErrorMessage>{error}</ErrorMessage>
      <div className="row">
        <button type="button" className="primary" disabled={busy || !name.trim()}
          onClick={() => run(() => onSubmit({ name: name.trim(), category, description: orNull(description) }))}>
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

export function ExercisePicker({ exercises, value, onChange, onCreated }: {
  exercises: Exercise[];
  value: number | null;
  onChange: (id: number) => void;
  onCreated: (exercise: Exercise) => void;
}) {
  const [creating, setCreating] = useState(false);

  if (creating) {
    return (
      <ExerciseFields
        submitLabel="Create exercise"
        onCancel={() => setCreating(false)}
        onSubmit={async (input) => {
          const created = await api.createExercise(input);
          onCreated(created);
          onChange(created.id);
          setCreating(false);
        }}
      />
    );
  }

  return (
    <select required aria-label="Exercise" value={value ?? ''}
      onChange={(e) => (e.target.value === 'new' ? setCreating(true) : onChange(Number(e.target.value)))}>
      <option value="" disabled>Choose exercise</option>
      <option value="new">+ New exercise</option>
      {CATEGORIES.map((category) => {
        const matches = exercises.filter((e) => e.category === category);
        return matches.length > 0 && (
          <optgroup key={category} label={categoryLabel(category)}>
            {matches.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </optgroup>
        );
      })}
    </select>
  );
}
