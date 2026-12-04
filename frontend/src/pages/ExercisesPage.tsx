import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { ExerciseFields, Loading } from '../components';
import { useLoad } from '../hooks';
import { categoryLabel } from '../training';
import { CATEGORIES } from '../types';

export function ExercisesPage() {
  const { data: exercises, error, reload } = useLoad(api.exercises, []);
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);

  if (!exercises) return <Loading error={error} />;
  const matches = exercises
    .filter((e) => e.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <div className="row spread">
        <h1>Exercises</h1>
        {!adding && <button onClick={() => setAdding(true)}>Add exercise</button>}
      </div>
      {adding && (
        <ExerciseFields submitLabel="Save exercise" onCancel={() => setAdding(false)} onSubmit={async (input) => {
          await api.createExercise(input);
          setAdding(false);
          reload();
        }} />
      )}
      {exercises.length === 0
        ? <p className="muted">No exercises yet.</p>
        : <input type="search" aria-label="Search exercises" placeholder="Search" value={search}
            onChange={(e) => setSearch(e.target.value)} />}
      {CATEGORIES.map((category) => {
        const group = matches.filter((e) => e.category === category);
        return group.length > 0 && (
          <section key={category}>
            <h2>{categoryLabel(category)}</h2>
            <ul className="list">
              {group.map((e) => <li key={e.id}><Link to={`/exercises/${e.id}`}>{e.name}</Link></li>)}
            </ul>
          </section>
        );
      })}
    </>
  );
}
