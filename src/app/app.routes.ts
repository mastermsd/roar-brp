import { Routes } from '@angular/router';
import { Home } from './home/home';
import { MONTHS } from './reading-plan';

export const routes: Routes = [
  { path: '', component: Home, pathMatch: 'full' },
  {
    path: ':month',
    component: Home,
    canMatch: [(_route, segments) => MONTHS.some((month) => month === segments[0].path)],
  },
  { path: '**', redirectTo: '' },
];
