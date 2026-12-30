# Harness invocation

Stage: run `scripts/validity-gates.ts --nightly`; are `NIGHTLY_EXAMPLE_COUNT` examples and `NIGHTLY_DRIVER_SAMPLES` driver samples actually executed?

## Command and observed result (fixed seed 1)

`bun run scripts/validity-gates.ts --nightly --master-seed 1 --out /tmp/nightly-seed1.json`

- Exit code `0`, wall clock `12m43s`.
- `kind: "nightly_gate"`, `masterSeed: "1"`, `examples: 20000`, `driverSampleCount: 2`, `blocked: false`.
- `driversSampled`: 10 day-granularity drivers (`apiary_season_loop`, `aquaculture_year`, `cash_out`, `custom_hire_year`, `dairy_day_loop`, `malting_contract_year`, `noop_loop`, `null`, `risk_first_insurance`, `tenant_farmer`).
- `driverSamples` length 20 (= 10 drivers × 2 seeds; each seed runs the driver twice for determinism).
- `horizonsSampled: [1]`, `yearDriversIncluded: false`, `exampleFailures: []`, `metamorphicFailures: []`, `exploitViolations: []`.
- `reportHash: "ff304cc90e0986c34e23cb14cbf1c81f9e94a4d7244ec19ed36b52ceb2c3cc16"`, `seedSetHash: "792c4e6b6be676d0c03d459a3d2e877174a38bc39e0f5b07e4bd30707017a9b4"`.
- `artifact.schemaVersion: 1`, `artifact.reportHash` equals the top-level `reportHash`.

## Works

- `runNightlyHarness` (`src/farmbench/validity/nightly-harness.ts:264-367`) does execute `NIGHTLY_EXAMPLE_COUNT` (`:66`, 20,000) and, per day-granularity driver, `NIGHTLY_DRIVER_SAMPLES` (`:69`, 2) seeds run twice. The counts in the emitted JSON match the constants.
- `scripts/validity-gates.ts#runNightly` (`:177-276`) passes `examples`, `driverSamples`, `days: 1` and the `--require-minimums` flag through to the harness.

## Broken or missing

- **Only the 1-day horizon is sampled.** `scripts/validity-gates.ts#runNightly` hard-codes `days: 1` (`:202`) and never sets `includeYearDrivers`. The report proves it: `horizonsSampled: [1]`, `yearDriversIncluded: false`. A grep for `includeYearDrivers` finds only `nightly-harness.ts` itself — the option has **no live caller** anywhere in `src/` or `scripts/`. The 365-day season the benchmark is actually scored on is never exercised by the nightly gate.
- The end-to-end engine sample is 1 day on the standalone script path (`engineSampleDays` defaults to 1); only the verifier path inside `production-verifiers.ts:152` passes `engineSampleDays: 7`.
- Cost: the full run takes ~13 min in this environment; on the release path the same sweep is also executed inside `validity-gates --collect` (see stage 7).

## How to fix

- Make the release nightly sample at least one full-year driver (`includeYearDrivers: true` with a small pinned set) or a fixed multi-day horizon, and surface the horizon so a reviewer can see the coverage.
- Remove the dead `includeYearDrivers` option or give it a live caller and a test.
- Consider caching/reusing the collect-path nightly sweep so the release does not pay for it twice.

## Evidence

- Runtime-probed (`--master-seed 1`, full defaults): see probe log in [verification.md](verification.md).
- Source-verified: `src/farmbench/validity/nightly-harness.ts:66,69,264-367`, `scripts/validity-gates.ts:177-276`.
