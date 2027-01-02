import { computed, Injectable, signal } from '@angular/core';
import { PlanId, PLANS } from './reading-plan';

const PLAN_KEY = 'roar-brp.plan';

/** Where each plan's ticks are stored. `bible` keeps the key from before there were more plans. */
const READ_KEYS: Record<PlanId, string> = {
  bible: 'roar-brp.read',
  old: 'roar-brp.read.old',
  new: 'roar-brp.read.new',
  'new-6-months': 'roar-brp.read.new-6-months',
};

type Dates = ReadonlySet<string>;

/** Remembers the chosen plan, and per plan which dates have been read, on this device. */
@Injectable({ providedIn: 'root' })
export class Progress {
  private readonly chosen = signal<PlanId>(loadPlan());
  private readonly read = signal<Record<PlanId, Dates>>({
    bible: load('bible') ?? new Set(),
    old: load('old') ?? new Set(),
    new: load('new') ?? new Set(),
    'new-6-months': load('new-6-months') ?? new Set(),
  });

  readonly plan = this.chosen.asReadonly();
  private readonly current = computed(() => this.read()[this.plan()]);

  choose(plan: PlanId): void {
    this.chosen.set(plan);
    save(PLAN_KEY, plan);
  }

  isRead(date: string): boolean {
    return this.current().has(date);
  }

  toggle(date: string): void {
    const plan = this.plan();
    // Start from what is stored, so ticks made in another browser tab are kept.
    const next = new Set(load(plan) ?? this.current());
    if (this.isRead(date)) {
      next.delete(date);
    } else {
      next.add(date);
    }
    this.read.update((read) => ({ ...read, [plan]: next }));
    save(READ_KEYS[plan], JSON.stringify([...next].sort()));
  }
}

function load(plan: PlanId): Dates | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(READ_KEYS[plan]) ?? '[]');
    return Array.isArray(stored) ? new Set(stored) : null;
  } catch {
    return null;
  }
}

function loadPlan(): PlanId {
  try {
    const stored = localStorage.getItem(PLAN_KEY);
    return PLANS.find((plan) => plan.id === stored)?.id ?? 'bible';
  } catch {
    return 'bible';
  }
}

function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is blocked or full: changes still work until the page closes.
  }
}
