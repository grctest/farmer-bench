# Stage 4 - Regression probe

Question: lower the sample counts or tamper with a driver; does `blocked` flip and does the script exit nonzero?

## What works

With `--require-minimums`, `belowMinimums` is true when `examples < NIGHTLY_EXAMPLE_COUNT` or `driverSamples < NIGHTLY_DRIVER_SAMPLES` (`src/farmbench/validity/nightly-harness.ts:332-334`), which feeds `blocked` (`nightly-harness.ts:335-346`). A tampered driver shows up through `deterministic` (two runs must hash equal) or `inBand` (the driver's own opening NAV), and either flips `blocked` (`nightly-harness.ts:345`). `runNightly` returns 1 when `report.blocked` or a failed `--check` (`scripts/validity-gates.ts:272`).

## What is broken

Without `--require-minimums` - the default for a direct `--nightly` invocation - lowering counts does **not** flip `blocked`; zero counts do (`examples === 0 || driverSamples === 0`), but 1 example and 1 driver sample pass as long as nothing fails. That is documented as smoke behaviour but means the prompt's exact invocation is not a regression gate. The release step passes the flag, so release is protected.

## Fix

Same as stage 1: default `--nightly` to minimums or label smoke runs explicitly.

Runtime: not re-probed; counts were not executed.
