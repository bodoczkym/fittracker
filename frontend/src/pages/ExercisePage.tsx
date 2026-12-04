import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { ErrorMessage, ExerciseFields, Loading } from '../components';
import { useAction, useLoad } from '../hooks';
import { categoryLabel } from '../training';

export function ExercisePage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data, error, reload } = useLoad(() => Promise.all([api.exercises(), api.history(id)]), [id]);
  const [editing, setEditing] = useState(false);
  const action = useAction();

  if (!data) return <Loading error={error} />;
  const exercise = data[0].find((e) => e.id === id);
  if (!exercise) return <ErrorMessage>Exercise not found</ErrorMessage>;
  const history = data[1].filter((h) => h.actualPerformance);

  if (editing) {
    return (
      <ExerciseFields exercise={exercise} submitLabel="Save exercise" onCancel={() => setEditing(false)}
        onSubmit={async (input) => {
          await api.updateExercise(id, input);
          setEditing(false);
          reload();
        }} />
    );
  }

  function remove(name: string) {
    if (!confirm(`Delete ${name}?`)) return;
    void action.run(async () => {
      await api.deleteExercise(id);
      navigate('/exercises', { replace: true });
    });
  }

  return (
    <>
      <h1>{exercise.name}</h1>
      <p className="muted">{categoryLabel(exercise.category)}</p>
      {exercise.description && <p>{exercise.description}</p>}
      <section>
        <h2>History</h2>
        {history.length === 0 && <p className="muted">Nothing logged yet.</p>}
        <ul className="list">
          {history.map((h, index) => (
            <li key={index}>
              <div>
                <strong>{h.actualPerformance}</strong>{h.actualRpe != null && ` @${h.actualRpe}`}
                {h.notes && <div className="muted">{h.notes}</div>}
              </div>
              <span className="muted">{h.sessionDate}</span>
            </li>
          ))}
        </ul>
      </section>
      <ErrorMessage>{action.error}</ErrorMessage>
      <div className="row">
        <button onClick={() => setEditing(true)}>Edit</button>
        <button className="danger" disabled={action.busy} onClick={() => remove(exercise.name)}>Delete</button>
      </div>
    </>
  );
}
