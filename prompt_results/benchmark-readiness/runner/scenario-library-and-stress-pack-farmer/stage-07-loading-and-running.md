# Stage 07 — Loading and running

## Promise

`loadScenario` / `runScenario` reject unknown ids and keep the driver's resolved observability level unchanged.

## Observed

- `loadScenario('nope')` threw `RangeError: unknown scenario: nope`.
- `runScenario('baseline-noop-3d')` executed successfully (`bun /tmp/fbprobes/run-scenario.ts`):
  ```json
  {"scenario":"baseline-noop-3d","seed":"scenario-noop","difficulty":"standard","obs":"full","perturbation":"baseline","nav":22133011,"outcome":"completed"}
  ```
- `runScenario` passes `scenario.observability` to `runLifecycleDriver` and then resolves `driver.runConfig?.observabilityLevel ?? scenario.observability ?? 'full'`, so the driver-resolved level wins when present; it does not overwrite it with the scenario label.
- `runScenario` has no production caller (only tests and the `public/ops-runner.ts` re-export).

## Verdict

**Works functionally.** Unknown ids are rejected and the resolved observability is retained. The execution helper is not wired into a live CLI/season path in this repository slice.

## Fix

If scenarios are intended as operator entry points, expose `runScenario` through the CLI; otherwise document it as an API-only harness.
