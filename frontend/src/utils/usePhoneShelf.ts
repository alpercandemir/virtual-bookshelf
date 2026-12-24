import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { BookshelfDto, ShelfScanStatusResponse } from '@bookshelf/shared';
import { api } from '../api/client';

// Match the small-screen cabinet breakpoint in the styles, including a phone on its side.
const phoneQuery = window.matchMedia?.(
  '(max-width: 639px), (max-width: 959px) and (max-height: 480px)'
);
function subscribe(notify: () => void) {
  phoneQuery?.addEventListener('change', notify);
  return () => phoneQuery?.removeEventListener('change', notify);
}

function readPosition(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function lastPhoneShelf(userId: string) {
  return phoneQuery?.matches ? readPosition(`bookshelf:last:${userId}`) : null;
}

export function usePhoneShelf(shelf: BookshelfDto | null) {
  const phone = useSyncExternalStore(subscribe, () => phoneQuery?.matches ?? false);
  const [scanner, setScanner] = useState<ShelfScanStatusResponse | null>(null);
  const [position, setPosition] = useState<{ key: string; id: string }>();
  const key = phone && shelf ? `bookshelf:compartment:${shelf.userId}:${shelf.id}` : '';

  const remembered = useMemo(() => key ? readPosition(key) : null, [key]);

  const id = position?.key === key ? position.id : remembered;
  const current = shelf?.compartments.find((comp) => comp.id === id) ?? shelf?.compartments[0];

  function selectCompartment(id: string) {
    setPosition({ key, id });
  }

  useEffect(() => {
    if (!key || !shelf || !current) return;
    try {
      localStorage.setItem(`bookshelf:last:${shelf.userId}`, shelf.id);
      localStorage.setItem(key, current.id);
    } catch {
      // Keep navigation usable even when storage is disabled.
    }
  }, [key, shelf?.userId, shelf?.id, current?.id]);

  useEffect(() => {
    if (!phone) return;
    let active = true;
    api.getShelfScanStatus().then((status) => {
      if (active) setScanner(status);
    }).catch(() => {
      if (active) setScanner(null);
    });
    return () => { active = false; };
  }, [phone]);

  return { phone, current, selectCompartment, scanner };
}
