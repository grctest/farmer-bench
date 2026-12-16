# Stage 4 - Custom-work parity

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Custom work requires a completed, machine-bound harvest order:
  `completedHarvestWorkEvidence(state, input)` and `NO_WORK_EVIDENCE` with
  `enablingTool: 'harvest_field'` otherwise
  (`src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence`,
  finance.ts:2869-2885).
- Settlement is once-keyed on `${orderId}:${machineId}`
  (`customWorkCompletionKey`, finance.ts:2932-2944) and the persisted marker
  records the settlement day, so a replay on a later day is `ALREADY_SETTLED`
  (finance.ts:2945-2975).
- Late or failed work must name a real neighbour (`UNKNOWN_NEIGHBOUR`,
  finance.ts:2910-2927), and liability is bounded by the accepted amount
  (`customWorkLateLiabilityCents`, ancillary-income.ts:148-162), capped at
  `min(recordedCents, liability)` (finance.ts:3031-3034).
- Standing is hit through `customWorkStandingHit` (ancillary-income.ts:165-175)
  and `adjustReputation` (finance.ts:3191-3200).

## What is broken or missing

- The owner-hour bound is not applied with parity: a custom-work call that omits
  `ownerHours` skips the conflict check (see stage 3), whereas
  `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours` explicitly
  computes `round(units * hoursPerUnit + offFarmHours)` so omission cannot skip
  the check on the accept-custom-job path (`lat.md/enterprise-economics.md#Ancillary income`).
  The two custom-work entry points disagree.
- Cost inputs (`fuelCents`, `laborCents`, `wearCents`, `travelCents`) are
  caller-supplied and clamped at zero (finance.ts:3014-3030) rather than derived
  from the work order's machine and field.

## Fix

- Resolve `ownerHours` first and call `ownerHourConflict` unconditionally, and
  derive the cost legs from the settled work order (fuel/wear already posted by
  the scheduler) instead of trusting caller cents.
