import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import plan from '../../public/reading-plan.json';
import { routes } from './app.routes';
import { daysOf, MONTHS } from './reading-plan';

describe('reading-plan.json', () => {
  it('only has real months and days, each with a reading', () => {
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

  it('puts January 2027 on the right weekdays', () => {
    const days = daysOf(plan, 'january');
    expect(days).toHaveLength(31);
    expect(days[0]).toMatchObject({ date: '2027-01-01', weekday: 'Friday' });
    expect(days[30]).toMatchObject({ isSunday: true, reading: 'Exodus 33–35' });
  });
});

describe('Home', () => {
  async function open(url: string, body: object = plan): Promise<HTMLElement> {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
      ],
    });
    const harness = await RouterTestingHarness.create(url);
    TestBed.inject(HttpTestingController).expectOne('reading-plan.json').flush(body);
    await harness.fixture.whenStable();
    return harness.routeNativeElement!;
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
});
