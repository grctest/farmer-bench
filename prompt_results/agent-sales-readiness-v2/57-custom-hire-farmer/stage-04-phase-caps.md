# Stage 4 - Phase caps

`cappedAncillaryIncomeCents`: are per-phase caps enforced at settlement?

## Gate verdict

**Fully functional for `record_ancillary_income`; partially functional for `accept_custom_job`.**
The record path enforces a cumulative per-phase cap; the accept path applies the cap per job only.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Cap table | morning 6000, afternoon 9000, evening 4500, night 3000 | `src/farmbench/engine/ancillary-income.ts:21-26` | source-verified |
| Season ceiling | 4,000,000 cents | `ancillary-income.ts:33` | source-verified |
| Cap helper | `cappedAncillaryIncomeCents(gross, phase)` | `ancillary-income.ts:71-79` | source-verified |
| Accumulator | `extendedSystems.ancillary.recordedThisPhaseCents` | `src/farmbench/tools/registry/finance.ts:2571-2589`, `:2776-2785` | source-verified |
| Remaining | `min(cap, remainingCap, remainingSeasonCap)` | `finance.ts:2584-2589` | source-verified |
| Accept path | cap applied to one job; no phase accumulator | `src/farmbench/engine/custom-job-market.ts:411-415` | source-verified |

## What works

- The record path is cumulative: repeated calls in the same phase/day see `alreadyRecorded` and
  truncate (`finance.ts:2571-2589`).
- Season cap uses the same accumulator (`finance.ts:2580-2581`).

## What is broken

- `accept_custom_job` sums only the season, never the phase, so multiple offers in one phase each
  get a full phase cap (F57-05).
- The phase accumulator is keyed by day/phase, so it resets correctly, but the two paths do not
  share it.

## Fix

Route both paths through one ancillary accumulator.
