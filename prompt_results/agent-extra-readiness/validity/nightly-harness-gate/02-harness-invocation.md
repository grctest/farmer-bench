# Stage 2 — Harness invocation

Run `--nightly`: are `NIGHTLY_EXAMPLE_COUNT` examples and `NIGHTLY_DRIVER_SAMPLES` driver samples actually executed?

**What works [S/R].** `scripts/validity-gates.ts#runNightly:145-176` calls `runNightlyHarness({masterSeed, examples: NIGHTLY_EXAMPLE_COUNT, driverSamples: NIGHTLY_DRIVER_SAMPLES, days: 1})` (`:150-155`) and returns exit 1 when `report.blocked`. `runNightlyHarness:250-346` executes `runRandomizedExamples(masterSeed, examples)` (`:263`), `checkEndToEndExample` (`:288`), `runMetamorphicSuite` (`:291`), per-seed exploit suites (`:269-287`) and `runLifecycleDriver` twice per day-granularity driver (`:304-318`) for determinism and band checks. Runtime probe: `bun run validity:gates -- --nightly --master-seed 1 --pretty` → exit 0, `examples:20000`, `driverSampleCount:2`, `driverSamples:20` (2 seeds × 10 day-granularity drivers), `exampleFailures:0`.

**What is broken [S].** `runNightly` does **not** pass `requireMinimums: true`, although it passes full counts. `runNightlyHarness:320-323` only sets `belowMinimums` when that flag is true; the doc (`lat.md/validity.md:17`) says "the release nightly gate passes true". If the counts in `runNightly` were lowered (e.g. for a fast CI job), `blocked` would not flip and the script would still exit 0. Also `days: 1` is hard-coded, so `horizonsSampled` is always `[1]` despite the report exposing a horizon field.

**Fix.** Pass `requireMinimums: true` in `runNightly`, and expose `--days` so a release nightly can sample a full horizon.
