import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { Progress } from '../progress';
import { PlanId, PLANS } from '../reading-plan';

@Component({
  selector: 'app-settings',
  styleUrl: './settings.scss',
  templateUrl: './settings.html',
})
export class Settings {
  protected readonly progress = inject(Progress);
  protected readonly groups = [...new Set(PLANS.map((plan) => plan.name))].map((name) => ({
    name,
    plans: PLANS.filter((plan) => plan.name === name),
  }));

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly form = viewChild.required<ElementRef<HTMLFormElement>>('form');

  open(): void {
    const form = this.form().nativeElement;
    // Back to the current plan, in case another one was picked and then cancelled.
    form.reset();
    this.dialog().nativeElement.showModal();
    form.querySelector<HTMLInputElement>(':checked')?.focus();
  }

  protected save(): void {
    this.progress.choose(new FormData(this.form().nativeElement).get('plan') as PlanId);
  }
}
