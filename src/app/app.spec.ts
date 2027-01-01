import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import newTestament from '../../public/new-testament-plan.json';
import oldTestament from '../../public/old-testament-plan.json';
import plan from '../../public/reading-plan.json';
import { routes } from './app.routes';
import { daysOf, MONTHS, ReadingPlan } from './reading-plan';

const schedules = [
  ['reading-plan.json', plan],
  ['old-testament-plan.json', oldTestament],
  ['new-testament-plan.json', newTestament],
] as const;

describe('schedules', () => {
  it.each(schedules)('%s only has real months and days, each with a reading', (_file, plan) => {
    for (const [month, days] of Object.entries(plan.months)) {
      const index = MONTHS.findIndex((name) => name === month);
      expect(index, `unknown month "${month}"`).toBeGreaterThanOrEqual(0);
      const lastDay = new Date(plan.year, index + 1, 0).getDate();
      for (const [day, reading] of Object.entries(days)) {
        expect(day, `${month} ${day}`).toMatch(/^[1-9]\d?$/);
        expect(Number(day), `${month} ${day}`).toBeLessThanOrEqual(lastDay);
        expect(reading.trim(), `${month} ${day}`).not.toBe('');
      }
    }
  });

  function readings(plan: ReadingPlan) {
    return MONTHS.flatMap((month) => daysOf(plan, month)).filter((day) => day.reading);
  }

  it('reads the Old Testament every day, from Genesis to Malachi', () => {
    const days = readings(oldTestament);
    expect(days).toHaveLength(365);
    expect(days[0].reading).toMatch(/^Genesis 1–/);
    expect(days[364].reading).toMatch(/^Malachi .*4$/);
  });

  it('reads one New Testament chapter a day, on weekdays only', () => {
    const days = readings(newTestament);
    expect(days).toHaveLength(260);
    expect(days[0]).toMatchObject({ date: '2027-01-01', reading: 'Matthew 1' });
    expect(days[259]).toMatchObject({ date: '2027-12-31', reading: 'Revelation 22' });
    expect(days.filter((day) => /^S/.test(day.weekday))).toEqual([]);
  });

  it('puts January 2027 on the right weekdays', () => {
    const days = daysOf(plan, 'january');
    expect(days).toHaveLength(31);
    expect(days[0]).toMatchObject({ date: '2027-01-01', weekday: 'Friday' });
    expect(days[30]).toMatchObject({ isSunday: true, reading: 'Exodus 33–35' });
  });
});

describe('Home', () => {
  async function open(
    url: string,
    body: object = plan,
    file = 'reading-plan.json',
  ): Promise<HTMLElement> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
      ],
    });
    const harness = await RouterTestingHarness.create(url);
    TestBed.inject(HttpTestingController).expectOne(file).flush(body);
    await harness.fixture.whenStable();
    return harness.routeNativeElement!;
  }

  async function choose(page: HTMLElement, name: string, file: string, body: object) {
    page.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!.click();
    TestBed.tick();
    TestBed.inject(HttpTestingController).expectOne(file).flush(body);
    await TestBed.inject(ApplicationRef).whenStable();
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => vi.useRealTimers());

  it('shows the current month on the homepage', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 2, 15) });
    const page = await open('/');
    expect(page.querySelector('h1')?.textContent).toBe('march');
    expect(page.querySelectorAll('nav a')).toHaveLength(12);
    expect(page.querySelectorAll('li')).toHaveLength(31);
  });

  it('says so when a month has no readings', async () => {
    const page = await open('/february', { ...plan, months: {} });
    expect(page.querySelector('.message')?.textContent).toContain('No readings yet');
  });

  it('remembers a ticked day, and unticks it again', async () => {
    let page = await open('/january');
    page.querySelector<HTMLInputElement>('input')!.click();

    page = await open('/january');
    const box = page.querySelector<HTMLInputElement>('input')!;
    expect(box.checked).toBe(true);
    expect(page.querySelector('.progress')?.textContent).toContain('1/31');

    box.click();
    expect(localStorage.getItem('roar-brp.read')).toBe('[]');
  });

  it('keeps the ticks of each plan apart, and remembers the plan', async () => {
    localStorage.setItem('roar-brp.read', '["2027-01-01","2027-01-02"]');
    let page = await open('/january');
    expect(page.querySelector('.progress')?.textContent).toContain('2/31');

    await choose(page, 'Old Testament', 'old-testament-plan.json', oldTestament);
    expect(page.querySelector('h1')?.textContent).toBe('january');
    expect(page.querySelector('.progress')?.textContent).toContain('0/31');
    page.querySelector<HTMLInputElement>('input')!.click();

    page = await open('/january', oldTestament, 'old-testament-plan.json');
    expect(page.querySelector('[aria-pressed="true"]')?.textContent?.trim()).toBe('old');
    expect(page.querySelector('.progress')?.textContent).toContain('1/31');

    await choose(page, 'Whole Bible', 'reading-plan.json', plan);
    expect(page.querySelector('.progress')?.textContent).toContain('2/31');
    expect(localStorage.getItem('roar-brp.read')).toBe('["2027-01-01","2027-01-02"]');
  });

  it('shows catch-up days without a checkbox, and leaves them out of the total', async () => {
    localStorage.setItem('roar-brp.plan', 'new');
    const page = await open('/january', newTestament, 'new-testament-plan.json');
    expect(page.querySelectorAll('li')).toHaveLength(31);
    expect(page.querySelectorAll('input')).toHaveLength(21);
    expect(page.querySelectorAll('.catch-up')).toHaveLength(10);
    expect(page.querySelector('.progress')?.textContent).toContain('0/21');
  });
});
