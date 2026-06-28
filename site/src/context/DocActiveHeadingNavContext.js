import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

const DocActiveHeadingNavContext = createContext({
  activeHeadingNav: null,
  setActiveHeadingNav: () => {},
  activeH2Id: null,
  setActiveH2Id: () => {},
});

export function DocActiveHeadingNavProvider({children}) {
  const [activeHeadingNav, setActiveHeadingNavState] = useState(null);
  const [activeH2Id, setActiveH2Id] = useState(null);

  const setActiveHeadingNav = useCallback((value) => {
    setActiveHeadingNavState(value);
    if (!value) {
      setActiveH2Id(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      activeHeadingNav,
      setActiveHeadingNav,
      activeH2Id,
      setActiveH2Id,
    }),
    [activeHeadingNav, setActiveHeadingNav, activeH2Id],
  );

  return (
    <DocActiveHeadingNavContext.Provider value={value}>
      {children}
    </DocActiveHeadingNavContext.Provider>
  );
}

export function useDocActiveHeadingNav() {
  return useContext(DocActiveHeadingNavContext);
}
