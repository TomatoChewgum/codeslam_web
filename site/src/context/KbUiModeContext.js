import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';

const STORAGE_KEY = 'codeslam_kb_ui_mode';

const Ctx = createContext({
  mode: 'read',
  setMode: () => {},
  isEdit: false,
});

function readStoredMode() {
  if (typeof window === 'undefined') return null;
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'edit' || v === 'read') return v;
  } catch {
    /* ignore */
  }
  return null;
}

export function KbUiModeProvider({children}) {
  /** 首次无记录时为阅读模式；有记录则与上次一致（客户端尽早用 useLayoutEffect 同步，减少闪动） */
  const [mode, setModeState] = useState('read');

  useLayoutEffect(() => {
    const v = readStoredMode();
    if (v) setModeState(v);
  }, []);

  const setMode = useCallback((next) => {
    const m = next === 'edit' ? 'edit' : 'read';
    setModeState(m);
    try {
      localStorage.setItem(STORAGE_KEY, m);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({
      mode,
      setMode,
      isEdit: mode === 'edit',
    }),
    [mode, setMode],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useKbUiMode() {
  return useContext(Ctx);
}
