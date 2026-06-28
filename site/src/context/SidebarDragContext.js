import React, {createContext, useContext} from 'react';

const SidebarDragContext = createContext(null);

export function SidebarDragProvider({value, children}) {
  return <SidebarDragContext.Provider value={value}>{children}</SidebarDragContext.Provider>;
}

export function useSidebarDrag() {
  return useContext(SidebarDragContext);
}

