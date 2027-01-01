import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Progress } from '../progress';
import { daysOf, Month, MONTHS, PLANS, ReadingPlan, toIsoDate } from '../reading-plan';

@Component({
  imports: [RouterLink],
  selector: 'app-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
  host: { '(document:visibilitychange)': 'today.set(now())' },
})
export class Home {
  /** From the URL; absent on the homepage, which shows the current month. */
  readonly month = input<Month>();

  protected readonly progress = inject(Progress);
  protected readonly plans = PLANS;
  protected readonly months = MONTHS;
  protected readonly now = () => toIsoDate(new Date());
  protected readonly today = signal(this.now());

  protected readonly file = computed(
    () => PLANS.find((plan) => plan.id === this.progress.plan())!.file,
  );
  protected readonly plan = httpResource<ReadingPlan>(() => this.file());

  protected readonly activeMonth = computed(
    () => this.month() ?? MONTHS[Number(this.today().slice(5, 7)) - 1],
  );
  protected readonly days = computed(() =>
    this.plan.hasValue() ? daysOf(this.plan.value(), this.activeMonth()) : [],
  );
  protected readonly readingDays = computed(() => this.days().filter((day) => day.reading));
  protected readonly readCount = computed(
    () => this.readingDays().filter((day) => this.progress.isRead(day.date)).length,
  );
}
