import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { ErrorMessage, Loading } from '../components';
import { useAction, useLoad } from '../hooks';
import { dayLabel, today } from '../training';
import type { WorkoutDay } from '../types';

export function CyclePage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data, error, reload } = useLoad(() => Promise.all([api.cycle(id), api.sessions(id)]), [id]);
  const action = useAction();

  if (!data) return <Loading error={error} />;
  const [cycle, sessions] = data;
  const microcycles = Array.from({ length: cycle.numberOfMicrocycles }, (_, i) => i + 1);

  const start = (day: WorkoutDay, microcycleNumber: number) => action.run(async () => {
    const session = await api.createSession({
      workoutDayId: day.id,
      microcycleNumber,
      date: today(),
      location: sessions[0]?.location ?? null,
      notes: null,
    });
    navigate(`/sessions/${session.id}`);
  });

  function endCycle() {
    if (!confirm('End this cycle today?')) return;
    void action.run(async () => {
      await api.endCycle(id);
      reload();
    });
  }

  function deleteCycle() {
    if (!confirm(`Delete cycle ${cycle.cycleNumber} and its ${sessions.length} logged workouts? This cannot be undone.`)) return;
    void action.run(async () => {
      await api.deleteCycle(id);
      navigate('/', { replace: true });
    });
  }

  return (
    <>
      <h1>Cycle {cycle.cycleNumber} {!cycle.endDate && <span className="badge">Active</span>}</h1>
      <p className="muted">{cycle.startDate} to {cycle.endDate ?? 'now'}</p>
      {cycle.notes && <p>{cycle.notes}</p>}
      <ErrorMessage>{action.error}</ErrorMessage>

      {cycle.workoutDays.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Microcycle</th>{cycle.workoutDays.map((d) => <th key={d.id}>Day {d.dayNumber}</th>)}</tr>
            </thead>
            <tbody>
              {microcycles.map((m) => (
                <tr key={m}>
                  <th>{m}</th>
                  {cycle.workoutDays.map((d) => {
                    const session = sessions.find((s) => s.workoutDayId === d.id && s.microcycleNumber === m);
                    return (
                      <td key={d.id}>
                        {session
                          ? <Link to={`/sessions/${session.id}`}>{session.date.slice(5)}</Link>
                          : <button className="quiet" disabled={action.busy} onClick={() => start(d, m)}
                              aria-label={`Start day ${d.dayNumber}, microcycle ${m}`}>+</button>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cycle.workoutDays.map((d) => (
        <section className="card" key={d.id}>
          <h2>{dayLabel(d)}</h2>
          {d.notes && <p className="muted">{d.notes}</p>}
          <ul className="list">
            {d.plannedExercises.map((p) => (
              <li key={p.id}>
                <Link to={`/exercises/${p.exercise.id}`}>{p.exercise.name}</Link>
                <span className="muted">{p.sets} x {p.repRange}{p.targetRpe != null && ` @${p.targetRpe}`}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="row">
        <Link className="button" to={`/cycles/${id}/edit`}>Edit plan</Link>
        {!cycle.endDate && <button disabled={action.busy} onClick={endCycle}>End cycle</button>}
        <button className="danger" disabled={action.busy} onClick={deleteCycle}>Delete</button>
      </div>
    </>
  );
}
