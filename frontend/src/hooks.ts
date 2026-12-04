import { useCallback, useEffect, useRef, useState } from 'react';

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong');

export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    load().then(
      (result) => {
        if (!current) return;
        setData(result);
        setError(undefined);
      },
      (reason) => current && setError(messageOf(reason)),
    );
    return () => {
      current = false;
    };
  }, [...deps, version]);

  return { data, error, setData, reload: useCallback(() => setVersion((v) => v + 1), []) };
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function run(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run };
}

export function useAutosave<T>(value: T, savedValue: T, save: (value: T) => Promise<unknown>) {
  const [status, setStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [error, setError] = useState<string>();
  const latest = useRef(value);
  const saved = useRef(savedValue);
  const saveRef = useRef(save);
  const running = useRef(false);

  const flush = useCallback(async () => {
    if (running.current || latest.current === saved.current) return;
    running.current = true;
    try {
      while (latest.current !== saved.current) {
        const next = latest.current;
        setStatus('saving');
        await saveRef.current(next);
        saved.current = next;
      }
      setStatus('saved');
    } catch (reason) {
      setError(messageOf(reason));
      setStatus('error');
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => {
    latest.current = value;
    saveRef.current = save;
  });

  useEffect(() => {
    if (value === saved.current) return;
    setStatus('saving');
    const timer = setTimeout(flush, 700);
    return () => clearTimeout(timer);
  }, [value, flush]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('online', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('online', flush);
      void flush();
    };
  }, [flush]);

  return { status, error, retry: flush };
}
