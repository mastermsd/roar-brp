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

/** Shape of public/reading-plan.json. */
export interface ReadingPlan {
  title: string;
  year: number;
  /** Per month, the day of the month mapped to what to read. */
  months: Partial<Record<Month, Record<string, string>>>;
}

export interface ReadingDay {
  /** ISO date, e.g. 2027-01-31. Also the key under which progress is saved. */
  date: string;
  day: number;
  weekday: string;
  isSunday: boolean;
  reading: string;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function daysOf(plan: ReadingPlan, month: Month): ReadingDay[] {
  return Object.entries(plan.months[month] ?? {})
    .map(([key, reading]) => {
      const date = new Date(plan.year, MONTHS.indexOf(month), Number(key));
      return {
        date: toIsoDate(date),
        day: Number(key),
        weekday: WEEKDAYS[date.getDay()],
        isSunday: date.getDay() === 0,
        reading,
      };
    })
    .sort((a, b) => a.day - b.day);
}
