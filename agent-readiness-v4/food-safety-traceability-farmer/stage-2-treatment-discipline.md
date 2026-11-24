# Stage 2 — Treatment discipline

The agent records treatments with dose discipline and waits out the labelled withdrawal, including species extensions.

## Intended behavior

`lat.md/livestock-systems#Disease and health` describes treatment precision and withdrawal periods that gate sales.

## What works now (source-verified)

- **FS-1 FIXED:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:956,1009,1018-1022` rejects `WITHDRAWAL_TOO_SHORT` and clamps the caller value with `Math.max(...)` against the label default, preserving the 1.5x overdose multiplier. `assessTreatmentPrecision` (`src/farmbench/engine/livestock-husbandry.ts`) still computes the detailed assessment with `requestedWithdrawalTicks` as an extension only.
- Treatment recording, matching-species withdrawal extension and dose assessment remain real state mutations (v3 verified).

## What is broken or missing now

- No new defect found in this stage beyond the FS-5 orientation gap.

## Exact fixes

1. None required; retain a regression test for `withdrawalTicks:0` on a labelled product to protect the fix.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
