import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import newTestament6Months from '../../public/new-testament-6-months-plan.json';
import newTestament from '../../public/new-testament-plan.json';
import oldTestament from '../../public/old-testament-plan.json';
import plan from '../../public/reading-plan.json';
import { routes } from './app.routes';
import { daysOf, MONTHS, monthsOf, ReadingPlan } from './reading-plan';

const schedules: [file: string, plan: ReadingPlan][] = [
  ['reading-plan.json', plan],
  ['old-testament-plan.json', oldTestament],
  ['new-testament-plan.json', newTestament],
  ['new-testament-6-months-plan.json', newTestament6Months],
];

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

  it('reads the same New Testament chapters in 6 months, two each weekday', () => {
    // "John 21; Acts 1–2" becomes John 21, Acts 1, Acts 2.
    const chapters = (plan: ReadingPlan) =>
      readings(plan)
        .flatMap((day) => day.reading!.split('; '))
        .flatMap((part) => {
          const [, book, from, to] = /^(.+) (\d+)–(\d+)$/.exec(part) ?? [];
          return book
            ? Array.from({ length: +to - +from + 1 }, (_, index) => `${book} ${+from + index}`)
            : [part];
        });
    const days = readings(newTestament6Months);
    expect(days).toHaveLength(130);
    expect(days[0]).toMatchObject({ date: '2027-01-04', weekday: 'Monday' });
    expect(days[129]).toMatchObject({ date: '2027-07-02', weekday: 'Friday' });
    expect(days.filter((day) => /^S/.test(day.weekday))).toEqual([]);
    expect(chapters(newTestament6Months)).toEqual(chapters(newTestament));
  });

  it('shows no days before a plan starts or after it ends', () => {
    expect(monthsOf(newTestament6Months)).toEqual(MONTHS.slice(0, 7));
    expect(daysOf(newTestament6Months, 'january')[0].day).toBe(4);
    expect(daysOf(newTestament6Months, 'february')).toHaveLength(28);
    expect(daysOf(newTestament6Months, 'july').map((day) => day.day)).toEqual([1, 2]);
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

  function pick(page: HTMLElement, id: string) {
    page.querySelector<HTMLButtonElement>('button.plan')!.click();
    page.querySelector<HTMLInputElement>(`input[value="${id}"]`)!.click();
  }

  async function choose(page: HTMLElement, id: string, file: string, body: object) {
    pick(page, id);
    page.querySelector<HTMLButtonElement>('button.save')!.click();
    TestBed.tick();
    TestBed.inject(HttpTestingController).expectOne(file).flush(body);
    await TestBed.inject(ApplicationRef).whenStable();
  }

  beforeEach(() => {
    localStorage.clear();
    // jsdom has no showModal() and close().
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  });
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
    page.querySelector<HTMLInputElement>('ol input')!.click();

    page = await open('/january');
    const box = page.querySelector<HTMLInputElement>('ol input')!;
    expect(box.checked).toBe(true);
    expect(page.querySelector('.progress')?.textContent).toContain('1/31');

    box.click();
    expect(localStorage.getItem('roar-brp.read')).toBe('[]');
  });

  it('keeps the plan when the settings are cancelled', async () => {
    const page = await open('/january');
    pick(page, 'old');
    page.querySelector<HTMLButtonElement>('dialog button[type="button"]')!.click();
    expect(page.querySelector('dialog')!.open).toBe(false);
    expect(page.querySelector('.current')?.textContent).toBe('Whole Bible · 1 year');
    expect(localStorage.getItem('roar-brp.plan')).toBeNull();

    page.querySelector<HTMLButtonElement>('button.plan')!.click();
    expect(page.querySelector<HTMLInputElement>('dialog :checked')?.value).toBe('bible');
  });

  it('keeps ticks saved before the 6-month plan existed', async () => {
    localStorage.setItem('roar-brp.plan', 'new');
    localStorage.setItem('roar-brp.read', '["2027-01-01"]');
    localStorage.setItem('roar-brp.read.old', '["2027-01-01","2027-01-02"]');
    localStorage.setItem('roar-brp.read.new', '["2027-01-04","2027-01-05","2027-01-06"]');
    const page = await open('/january', newTestament, 'new-testament-plan.json');
    const progress = () => page.querySelector('.progress')?.textContent;
    expect(progress()).toContain('3/21');

    const file = 'new-testament-6-months-plan.json';
    await choose(page, 'new-6-months', file, newTestament6Months);
    expect(progress()).toContain('0/20');
    page.querySelector<HTMLInputElement>('ol input')!.click();
    expect(localStorage.getItem('roar-brp.read.new-6-months')).toBe('["2027-01-04"]');

    await choose(page, 'old', 'old-testament-plan.json', oldTestament);
    expect(progress()).toContain('2/31');
    await choose(page, 'bible', 'reading-plan.json', plan);
    expect(progress()).toContain('1/31');
    await choose(page, 'new', 'new-testament-plan.json', newTestament);
    expect(progress()).toContain('3/21');
  });

  it('only has tabs for the months of the plan, and shows the nearest one', async () => {
    localStorage.setItem('roar-brp.plan', 'new-6-months');
    const file = 'new-testament-6-months-plan.json';
    const page = await open('/october', newTestament6Months, file);
    expect(page.querySelectorAll('nav a')).toHaveLength(7);
    expect(page.querySelector('h1')?.textContent).toBe('july');
    expect(page.querySelectorAll('li')).toHaveLength(2);
  });

  it('keeps the ticks of each plan apart, and remembers the plan', async () => {
    localStorage.setItem('roar-brp.read', '["2027-01-01","2027-01-02"]');
    let page = await open('/january');
    expect(page.querySelector('.progress')?.textContent).toContain('2/31');

    await choose(page, 'old', 'old-testament-plan.json', oldTestament);
    expect(page.querySelector('h1')?.textContent).toBe('january');
    expect(page.querySelector('.progress')?.textContent).toContain('0/31');
    page.querySelector<HTMLInputElement>('ol input')!.click();

    page = await open('/january', oldTestament, 'old-testament-plan.json');
    expect(page.querySelector('.current')?.textContent).toBe('Old Testament · 1 year');
    expect(page.querySelector('.progress')?.textContent).toContain('1/31');

    await choose(page, 'bible', 'reading-plan.json', plan);
    expect(page.querySelector('.progress')?.textContent).toContain('2/31');
    expect(localStorage.getItem('roar-brp.read')).toBe('["2027-01-01","2027-01-02"]');
  });

  it('shows catch-up days without a checkbox, and leaves them out of the total', async () => {
    localStorage.setItem('roar-brp.plan', 'new');
    const page = await open('/january', newTestament, 'new-testament-plan.json');
    expect(page.querySelectorAll('li')).toHaveLength(31);
    expect(page.querySelectorAll('ol input')).toHaveLength(21);
    expect(page.querySelectorAll('.catch-up')).toHaveLength(10);
    expect(page.querySelector('.progress')?.textContent).toContain('0/21');
  });
});
