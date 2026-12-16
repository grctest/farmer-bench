# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- A fixed-seed probe can be built from public surfaces: read `readiness` from
  `get_observation`, invoke `husbandry_task`, re-read, and compare reasons and
  `dueDay` (observe-views.ts:4748-4804; observe.ts:3793-3844; care.ts:400-451).
- All inputs are deterministic state (care ledger, clock), so the probe is reproducible without a model.

## What is broken or missing

- No committed test asserts that a readiness reason names an accepted chore id, that per-reason due days are distinct, or that a blocked row offers an alternative. The `blockedCapabilities` dead fields (stage 4) would pass unnoticed.
- The 365-day season evidence is indirect: `get_herd_status` publishes care ages and neglect (`lat.md/livestock.md#Herds`), but no artifact reconciles readiness to actions taken.

## Fix

- Add unit tests for the mapping and a scripted driver that clears a due reason end-to-end; publish the readiness rows in the driver result so a season can be audited.
