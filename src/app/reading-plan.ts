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
  {
    id: 'bible',
    file: 'reading-plan.json',
    name: 'Whole Bible',
    length: '1 year',
    days: 'every day',
  },
  {
    id: 'old',
    file: 'old-testament-plan.json',
    name: 'Old Testament',
    length: '1 year',
    days: 'every day',
  },
  {
    id: 'new',
    file: 'new-testament-plan.json',
    name: 'New Testament',
    length: '1 year',
    days: 'weekdays',
  },
  {
    id: 'new-6-months',
    file: 'new-testament-6-months-plan.json',
    name: 'New Testament',
    length: '6 months',
    days: 'weekdays',
  },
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

/** The months from the plan's first reading to its last, or all of them if it has none. */
export function monthsOf(plan: ReadingPlan): readonly Month[] {
  const filled = MONTHS.filter((month) => Object.keys(plan.months[month] ?? {}).length);
  return filled.length
    ? MONTHS.slice(MONTHS.indexOf(filled[0]), MONTHS.indexOf(filled[filled.length - 1]) + 1)
    : MONTHS;
}

export function daysOf(plan: ReadingPlan, month: Month): ReadingDay[] {
  const readings = plan.months[month] ?? {};
  let days = Object.keys(readings).map(Number);
  if (plan.catchUp && days.length) {
    // No catch-up days before the plan starts or after it ends.
    const months = monthsOf(plan);
    const first = month === months[0] ? Math.min(...days) : 1;
    const last =
      month === months[months.length - 1]
        ? Math.max(...days)
        : new Date(plan.year, MONTHS.indexOf(month) + 1, 0).getDate();
    days = Array.from({ length: last - first + 1 }, (_, index) => first + index);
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
