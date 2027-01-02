# ROAR Bible Reading Plan

A monthly Bible reading checklist with a terminal-style interface. The homepage shows the current
plan; `[change]` opens the settings, where you choose another one.

## Changing the schedule

Each plan has its own file in `public/`:

| Plan                    | File                               | Pace                                 |
| ----------------------- | ---------------------------------- | ------------------------------------ |
| Whole Bible, 1 year     | `reading-plan.json`                | every day                            |
| Old Testament, 1 year   | `old-testament-plan.json`          | every day                            |
| New Testament, 1 year   | `new-testament-plan.json`          | one chapter a day, on weekdays only  |
| New Testament, 6 months | `new-testament-6-months-plan.json` | two chapters a day, on weekdays only |

Each month lists its days, and each day holds the text to show:

```json
"february": {
  "1": "Exodus 36–38",
  "2": "Exodus 39–40"
}
```

- Weekdays are worked out from `year`, so you never type them.
- Days you leave out are not shown, unless the file has a `catchUp` text. Then they show that text
  and can't be ticked, like the weekends in the New Testament plans. A month with no days shows "No readings yet".
- The month tabs run from the first month with readings to the last one.
- `npm test` checks the files for misspelled months and days that don't exist.

Ticked days are saved per plan and by date in the browser (`localStorage`), so they stay on that device.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.2.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
