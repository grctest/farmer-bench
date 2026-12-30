# Blocking report

Stage: inspect `blocked`, `exampleFailures`, `metamorphicFailures`, `exploitViolations`, `driverSamples` and the seed-set hash in the emitted JSON.

## Observed report shape (seed 1, full run)

| Field | Observed |
|---|---|
| `blocked` | `false` |
| `examples` | `20000` |
| `driverSampleCount` | `2` |
| `driversSampled` | 10 day drivers |
| `driverSamples` | 20 rows, each with `driverId`, `seed`, `deterministic: true`, `inBand: true`, `navCents` |
| `horizonsSampled` | `[1]` |
| `yearDriversIncluded` | `false` |
| `exampleFailures` | `[]` |
| `metamorphicFailures` | `[]` |
| `exploitViolations` | `[]` |
| `seedSetHash` | `792c4e6b6be676d0c03d459a3d2e877174a38bc39e0f5b07e4bd30707017a9b4` |
| `reportHash` | `ff304cc90e0986c34e23cb14cbf1c81f9e94a4d7244ec19ed36b52ceb2c3cc16` |
| `artifact.schemaVersion` | `1` |
| `artifact.reportHash` | equals `reportHash` |

All fields named in the prompt are present and populated.

## Works

- `BlockingReport` (`src/farmbench/validity/nightly-harness.ts:41-60`) carries examples, example failures, driver samples, exploit samples, metamorphic failures, end-to-end failures, `blocked`, `driversSampled`, `horizonsSampled`, `yearDriversIncluded` and `seedSetHash`.
- `seedSetHash` is `canonicalHash({ seeds, exploitSeeds })` (`:365`) and is deterministic for a master seed: the two seed-1 probes (8-example smoke and 4-example below-min) both produced `a36b71223d7ddf65a294810b572b55941c14638d57ca51c82a40ebe693a1faff` for driverSamples=1, and the full run produced `792c4e6b…` for driverSamples=2.
- `blocked` is computed from zero samples, below-minimum counts (when `requireMinimums`), real example/metamorphic/end-to-end failures, exploit margin failures and non-deterministic/out-of-band driver samples (`:341-350`).

## Broken or missing

- `driversSampled` is derived from the selected driver list, not from the samples that actually ran (`nightly-harness.ts:359`: `[...new Set(drivers.map((driver) => driver.id))]`). Probe `--nightly --master-seed 1 --examples 0 --driver-samples 0` emitted `driversSampled` length 10 while `driverSamples` was empty; `blocked` was true, so the report was still fail-closed, but the scope field overstates what ran.
- `exampleFailures` in the script output is truncated to 20 (`scripts/validity-gates.ts` output object uses `.slice(0, 20)`); the wrapped `artifact.report` retains the full array, but the top-level field a reviewer reads first is truncated.
- `horizonsSampled` is always `[1]`; no 365-day horizon ever appears (see stage 2).

## How to fix

- Derive `driversSampled` from `driverSamplesOut.map(s => s.driverId)` (or include a separate `driversSelected` field).
- Report the full failure list (or explicitly say "truncated to first 20; see artifact") in the output summary.
- Record the actual horizon set from the sampled year/day drivers.

## Evidence

- Runtime-probed: the full seed-1 nightly report quoted above; the zero-sample `--check` probe quoted in [verification.md](verification.md).
- Source-verified: `src/farmbench/validity/nightly-harness.ts:41-60,341-367`.
