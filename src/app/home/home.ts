import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Progress } from '../progress';
import { daysOf, Month, MONTHS, monthsOf, PLANS, ReadingPlan, toIsoDate } from '../reading-plan';
import { Settings } from '../settings/settings';

@Component({
  imports: [RouterLink, Settings],
  selector: 'app-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
  host: { '(document:visibilitychange)': 'today.set(now())' },
})
export class Home {
  /** From the URL; absent on the homepage, which shows the current month. */
  readonly month = input<Month>();

  protected readonly progress = inject(Progress);
  protected readonly now = () => toIsoDate(new Date());
  protected readonly today = signal(this.now());

  protected readonly option = computed(() =>
    PLANS.find((plan) => plan.id === this.progress.plan())!,
  );
  protected readonly plan = httpResource<ReadingPlan>(() => this.option().file);

  /** The month tabs. While another plan loads, the tabs of the previous one stay. */
  protected readonly months = linkedSignal<ReadingPlan | undefined, readonly Month[]>({
    source: () => (this.plan.hasValue() ? this.plan.value() : undefined),
    computation: (plan, previous) => (plan ? monthsOf(plan) : (previous?.value ?? MONTHS)),
  });
  /** The asked month, or the nearest one that the plan covers. */
  protected readonly activeMonth = computed(() => {
    const asked = this.month() ?? MONTHS[Number(this.today().slice(5, 7)) - 1];
    const months = this.months();
    if (months.includes(asked)) {
      return asked;
    }
    const isBefore = MONTHS.indexOf(asked) < MONTHS.indexOf(months[0]);
    return isBefore ? months[0] : months[months.length - 1];
  });
  protected readonly days = computed(() =>
    this.plan.hasValue() ? daysOf(this.plan.value(), this.activeMonth()) : [],
  );
  protected readonly readingDays = computed(() => this.days().filter((day) => day.reading));
  protected readonly readCount = computed(
    () => this.readingDays().filter((day) => this.progress.isRead(day.date)).length,
  );
}
