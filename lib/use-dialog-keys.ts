'use client';

import { useEffect, useRef } from 'react';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

// Escape closes; focus moves into the topmost [role="dialog"] on open, Tab/Shift+Tab wrap inside it,
// and focus returns to the previously focused element on close.
export function useDialogKeys(open: boolean, close: () => void) {
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; });
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const topDialog = () => {
      const all = document.querySelectorAll<HTMLElement>('[role="dialog"]');
      return all[all.length - 1] ?? null;
    };
    const items = (d: HTMLElement) => Array.from(d.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
    const focusIn = () => {
      const d = topDialog();
      if (!d) return;
      if (d.contains(document.activeElement) && document.activeElement !== d) return;
      (items(d)[0] ?? d).focus();
    };
    // Drawers can keep links hidden until a slide-in transition ends, so retry once.
    focusIn();
    const t = setTimeout(focusIn, 250);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { closeRef.current(); return; }
      if (e.key !== 'Tab') return;
      const d = topDialog();
      if (!d) return;
      const list = items(d);
      if (list.length === 0) { e.preventDefault(); d.focus(); return; }
      const first = list[0];
      const last = list[list.length - 1];
      const a = document.activeElement;
      if (!d.contains(a) || a === d) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [open]);
}
