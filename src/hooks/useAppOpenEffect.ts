"use client";

import { useEffect, useRef } from "react";

/** Al montar (abrir la app) y al volver a la pestaña tras estar oculta. */
export function useAppOpenEffect(onOpen: () => void): void {
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  const wasHiddenRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      onOpenRef.current();
    }

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        wasHiddenRef.current = true;
        return;
      }
      if (wasHiddenRef.current) {
        wasHiddenRef.current = false;
        onOpenRef.current();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
}

export const WALLET_APP_OPEN_EVENT = "wallet-app-open";

/** Solo al reanudar (no en el montaje inicial). */
export function useAppResumeEffect(onResume: () => void): void {
  const onResumeRef = useRef(onResume);
  onResumeRef.current = onResume;
  const wasHiddenRef = useRef(false);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        wasHiddenRef.current = true;
        return;
      }
      if (wasHiddenRef.current) {
        wasHiddenRef.current = false;
        onResumeRef.current();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
}
