import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'roar-brp.read';

/** Remembers which dates have been read, on this device. */
@Injectable({ providedIn: 'root' })
export class Progress {
  private readonly read = signal<ReadonlySet<string>>(load() ?? new Set());

  isRead(date: string): boolean {
    return this.read().has(date);
  }

  toggle(date: string): void {
    // Start from what is stored, so ticks made in another browser tab are kept.
    const next = new Set(load() ?? this.read());
    if (this.read().has(date)) {
      next.delete(date);
    } else {
      next.add(date);
    }
    this.read.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next].sort()));
    } catch {
      // Storage is blocked or full: ticks still work until the page closes.
    }
  }
}

function load(): Set<string> | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? new Set(stored) : null;
  } catch {
    return null;
  }
}
