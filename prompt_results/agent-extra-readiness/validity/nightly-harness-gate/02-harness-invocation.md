# Stage 2 - Harness invocation

The operational entry point is `scripts/validity-gates.ts --nightly [--master-seed <seed>] [--examples <n>] [--driver-samples <n>] [--require-minimums] [--check <artifact.json>] [--out <artifact.json>] [--pretty]` (`scripts/validity-gates.ts:57-59`, help text `:78-84`).

## What the loop expects

With defaults, the nightly gate should execute the production sample counts (`NIGHTLY_EXAMPLE_COUNT` = 20,000 examples, `NIGHTLY_DRIVER_SAMPLES` = 2 driver seeds), sample the season-relevant drivers, and be runnable from the public CLI with a fixed seed.

## What works

- **Entry point exists and is real.** `main` dispatches `--nightly` to `runNightly` (`scripts/validity-gates.ts:117-119`), which calls `runNightlyHarness` (`:201-207`) and then `buildNightlyArtifact` (`:208`).
- **Default counts are production counts.** `countOption(args, '--examples', NIGHTLY_EXAMPLE_COUNT)` and `countOption(args, '--driver-samples', NIGHTLY_DRIVER_SAMPLES)` (`:188-193`) mean an unadorned invocation runs 20,000 examples and 2 driver seeds.
- **Examples are actually executed.** `runRandomizedExamples` (`nightly-harness.ts:230-247`) iterates every generated seed and runs one of the four probe families (`:119-176`, `CHECK_NAMES` at `:249`). 20,000 seeds are generated deterministically from the master seed (`generateHarnessSeeds`, `:100-116`).
- **Driver samples are actually executed.** The 10 day-granularity drivers are each run twice for each of the 2 seeds (`nightly-harness.ts:314-330`) - 40 driver runs at `days: 1` - and determinism and band membership are recorded per sample.
- **Fixed seed is supported.** `--master-seed` flows into all seed streams (`:184`, `:259`, `:274-278`, `:298-300`), so `--master-seed 1` is reproducible.

## What is broken or missing

- **F-03 (High) - the nightly never samples the 365-day season.** `runNightly` passes `days: 1` unconditionally (`scripts/validity-gates.ts:205`), and `NightlyHarnessOptions.includeYearDrivers` (`nightly-harness.ts:71-85`) has no caller anywhere in `src/` or `scripts/` (only the filter at `:310-313` and the field at `:354` read it). So the report always carries `horizonsSampled: [1]` and `yearDriversIncluded: false`, and the 12 year-granularity drivers - including `survivalist`, the canonical baseline - are never run by the nightly. The only 365-day regression check in the repo is the separate M9-12 baseline gate (see `06-baseline-gate.md`), covering three drivers on one seed.
- **F-06 (Medium) - the CLI bypasses the strict wrapper.** `runReleaseNightlyHarness` (`nightly-harness.ts:359-382`) is the function that forces `requireMinimums: true` and throws when minimums are unmet. The `--nightly` CLI does not call it; it calls `runNightlyHarness` directly and only gets strictness from the `--require-minimums` flag (`scripts/validity-gates.ts:200-207`). A manual `--nightly --examples 5 --driver-samples 1` therefore exits 0 and writes a `blocked: false` artifact that looks like a nightly pass.
- **F-13 (Low) - the horizon and driver set are not selectable.** There is no `--days`, `--include-year-drivers` or `--engine-sample-days` option on the CLI, even though `NightlyHarnessOptions` exposes all three (`nightly-harness.ts:71-85`). `engineSampleDays` is only ever set to 7 by the production verifier (`production-verifiers.ts:134`), never by the CLI.
- **F-14 (Low) - harness errors escape without an artifact.** `runNightly` does not catch exceptions from `runNightlyHarness`. For example `driverWithinBand` throws `RangeError` on a non-positive opening NAV (`lifecycle-drivers.ts:437-455`), and `runLifecycleDriver` failures propagate too. The process exits nonzero (so the release still stops), but no structured `BlockingReport` is written for review.

## How to fix

1. Add `--days`, `--include-year-drivers` and `--engine-sample-days` to `runNightly` and thread them into `runNightlyHarness`; have the release command include at least `survivalist` and `scripted_farm_year` over a 365-day horizon.
2. Call `runReleaseNightlyHarness` from `runNightly` instead of `runNightlyHarness` (and keep `--require-minimums` as an explicit override for dev runs), or make `requireMinimums` default true in the CLI path.
3. Wrap `runNightlyHarness` in `try/catch` in `runNightly`, convert a thrown error into a `BlockingReport` with `blocked: true` and an `endToEndFailures` entry, and still write `--out`.
