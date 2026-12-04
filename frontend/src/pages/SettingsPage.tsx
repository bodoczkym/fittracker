import { api, logout } from '../api';
import { ErrorMessage } from '../components';
import { useAction } from '../hooks';
import { today } from '../training';

export function SettingsPage() {
  const { busy, error, run } = useAction();

  async function download() {
    const data = await api.exportAll();
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `fittracker-${today()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="stack">
      <h1>Settings</h1>
      <p className="muted">Download all cycles, workouts and exercises as a JSON file.</p>
      <ErrorMessage>{error}</ErrorMessage>
      <button disabled={busy} onClick={() => run(download)}>Download backup</button>
      <button onClick={logout}>Log out</button>
    </div>
  );
}
