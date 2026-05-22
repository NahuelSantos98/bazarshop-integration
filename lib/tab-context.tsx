"use client";

import { createContext, useContext, useEffect } from "react";

const ActiveTabContext = createContext<string>("catalog");

export function ActiveTabProvider({
  value,
  children,
}: {
  value: string;
  children: React.ReactNode;
}) {
  return (
    <ActiveTabContext.Provider value={value}>{children}</ActiveTabContext.Provider>
  );
}

export function useActiveTab() {
  return useContext(ActiveTabContext);
}

export function useCloseDetailOnTabChange(
  tabKey: string,
  open: boolean,
  onClose: () => void
) {
  const activeTab = useActiveTab();

  useEffect(() => {
    if (open && activeTab !== tabKey) onClose();
  }, [activeTab, tabKey, open, onClose]);
}
