export const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
] as const;

export type Month = (typeof MONTHS)[number];

/** The plans to choose from. Each has its own schedule in public/ and its own ticks. */
export const PLANS = [
  { id: 'bible', file: 'reading-plan.json', name: 'Whole Bible' },
  { id: 'old', file: 'old-testament-plan.json', name: 'Old Testament' },
  { id: 'new', file: 'new-testament-plan.json', name: 'New Testament' },
] as const;

export type PlanId = (typeof PLANS)[number]['id'];

/** Shape of the schedules in public/. */
export interface ReadingPlan {
  title: string;
  year: number;
  /** If set, days without a reading are shown with this text and can't be ticked. */
  catchUp?: string;
  /** Per month, the day of the month mapped to what to read. */
  months: Partial<Record<Month, Record<string, string>>>;
}

export interface ReadingDay {
  /** ISO date, e.g. 2027-01-31. Also the key under which progress is saved. */
  date: string;
  day: number;
  weekday: string;
  isSunday: boolean;
  /** Absent on a catch-up day. */
  reading?: string;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function daysOf(plan: ReadingPlan, month: Month): ReadingDay[] {
  const readings = plan.months[month] ?? {};
  let days = Object.keys(readings).map(Number);
  if (plan.catchUp && days.length) {
    const lastDay = new Date(plan.year, MONTHS.indexOf(month) + 1, 0).getDate();
    days = Array.from({ length: lastDay }, (_, index) => index + 1);
  }
  return days
    .map((day) => {
      const date = new Date(plan.year, MONTHS.indexOf(month), day);
      return {
        date: toIsoDate(date),
        day,
        weekday: WEEKDAYS[date.getDay()],
        isSunday: date.getDay() === 0,
        reading: readings[day],
      };
    })
    .sort((a, b) => a.day - b.day);
}
