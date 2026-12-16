# Stage 2 - APH authority

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory` (425), `#harvestYieldsBefore` (471), caller `src/farmbench/tools/registry/insurance.ts:367`.

## What works

- APH is `average(last 10 years, at least 4)` with short histories filled from a replacement yield or the latest observed yield; empty history throws unless a replacement is supplied.
- The tool computes `yields` from `harvestYieldsBefore(state, cropId, yearIndex)` - persisted harvest-log bushels/acres from years before the current one - and passes them with the RMA profile. A caller-supplied APH is not read; the enroll handler derives it.
- Non-finite or negative yields throw rather than silently defaulting.

## What is broken

No defect: the guarantee cannot be inflated by a caller.

## Fix

None.
