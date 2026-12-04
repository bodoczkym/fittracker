import { useState } from 'react';
import { ApiError, login } from '../api';
import { ErrorMessage, Field } from '../components';
import { useAction } from '../hooks';

export function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { busy, error, run } = useAction();

  async function submit() {
    try {
      await login(username, password);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) throw new Error('Wrong username or password');
      throw reason;
    }
    onLogin();
  }

  return (
    <main className="login">
      <h1>FitTracker</h1>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void run(submit); }}>
        <Field label="Username">
          <input required autoComplete="username" autoCapitalize="none" value={username}
            onChange={(e) => setUsername(e.target.value)} />
        </Field>
        <Field label="Password">
          <input required type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <ErrorMessage>{error}</ErrorMessage>
        <button className="primary" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        {busy && <p className="muted">The server may need a moment to wake up.</p>}
      </form>
    </main>
  );
}
