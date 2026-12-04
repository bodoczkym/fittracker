import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ErrorMessage, Loading } from '../components';
import { useAction, useLoad } from '../hooks';
import { dayLabel, nextWorkout, today } from '../training';
import type { TrainingCycle } from '../types';

function NextWorkout({ cycle }: { cycle: TrainingCycle }) {
  const navigate = useNavigate();
  const { data: sessions, error } = useLoad(() => api.sessions(cycle.id), [cycle.id]);
  const action = useAction();

  if (!sessions) return <Loading error={error} />;
  const next = nextWorkout(cycle, sessions);
  const last = sessions[0];

  return (
    <>
      {next
        ? <p>Next: <strong>{dayLabel(next.day)}</strong>, microcycle {next.microcycleNumber} of {cycle.numberOfMicrocycles}</p>
        : <p className="muted">
            {cycle.workoutDays.length ? 'All workouts in this cycle are logged.' : 'Add workout days to start logging.'}
          </p>}
      <ErrorMessage>{action.error}</ErrorMessage>
      <div className="row">
        {next && (
          <button className="primary" disabled={action.busy} onClick={() => action.run(async () => {
            const session = await api.createSession({
              workoutDayId: next.day.id,
              microcycleNumber: next.microcycleNumber,
              date: today(),
              location: last?.location ?? null,
              notes: null,
            });
            navigate(`/sessions/${session.id}`);
          })}>
            Start workout
          </button>
        )}
        {last && <Link className="button" to={`/sessions/${last.id}`}>Open last workout</Link>}
      </div>
    </>
  );
}

export function CyclesPage() {
  const navigate = useNavigate();
  const { data: cycles, error } = useLoad(api.cycles, []);
  const action = useAction();

  if (!cycles) return <Loading error={error} />;
  const sorted = [...cycles].sort((a, b) => b.cycleNumber - a.cycleNumber);
  const active = cycles.find((c) => !c.endDate);

  function copyLatest() {
    const ending = active ? ` This ends cycle ${active.cycleNumber}.` : '';
    if (!confirm(`Start a copy of cycle ${sorted[0].cycleNumber} today?${ending}`)) return;
    void action.run(async () => {
      const created = await api.copyCycle(today());
      navigate(`/cycles/${created.id}`);
    });
  }

  return (
    <>
      <h1>Training</h1>
      {active && (
        <section className="card current stack">
          <h2><Link to={`/cycles/${active.id}`}>Cycle {active.cycleNumber}</Link> <span className="badge">Active</span></h2>
          <NextWorkout cycle={active} />
        </section>
      )}
      {cycles.length === 0 && <p className="muted">No training cycles yet. Create your first one to start.</p>}
      <ul className="list">
        {sorted.filter((c) => c !== active).map((c) => (
          <li key={c.id}>
            <Link to={`/cycles/${c.id}`}>Cycle {c.cycleNumber}</Link>
            <span className="muted">{c.startDate} to {c.endDate}</span>
          </li>
        ))}
      </ul>
      <ErrorMessage>{action.error}</ErrorMessage>
      <div className="row">
        <Link className="button" to="/cycles/new">New cycle</Link>
        {cycles.length > 0 && <button disabled={action.busy} onClick={copyLatest}>Copy latest cycle</button>}
      </div>
    </>
  );
}
