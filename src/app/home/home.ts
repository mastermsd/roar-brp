import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Progress } from '../progress';
import { daysOf, Month, MONTHS, ReadingPlan, toIsoDate } from '../reading-plan';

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
  protected readonly months = MONTHS;
  protected readonly now = () => toIsoDate(new Date());
  protected readonly today = signal(this.now());

  protected readonly plan = httpResource<ReadingPlan>(() => 'reading-plan.json');

  protected readonly activeMonth = computed(
    () => this.month() ?? MONTHS[Number(this.today().slice(5, 7)) - 1],
  );
  protected readonly days = computed(() =>
    this.plan.hasValue() ? daysOf(this.plan.value(), this.activeMonth()) : [],
  );
  protected readonly readCount = computed(
    () => this.days().filter((day) => this.progress.isRead(day.date)).length,
  );
}
