# Stage 3 — Performance night

**Question:** does `advanceWorkerPerformanceNight` run in its fixed position after delegation?

## What works (source-verified)

- `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`:519-559`) is a straight-line
  Night sequence. The relevant head is:
  `if (!delegationAdvanced) next = advanceDelegationNight(next, seed)` (`:528`),
  `next = rollWorkerReliabilityNight(next)` (`:529`),
  `next = advanceWorkerPerformanceNight(next)` (`:530`), then incidents/reproduction/processing/
  flower/postharvest/forage/hatchery/layer/predation/work-window/greenhouse/transplant/water/
  herd/species/chores/contractors/compliance/emergencies (`:531-557`).
- **`advanceWorkerPerformanceNight` has exactly one live caller**: `labor-system.ts:530`. Its
  symbol is `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`
  (`:270-331`): it scores each terminal task once using `compareTaskIds` and `lastScoredTaskId`
  (`:288-293`), folds reviewed/failed/refused quality through the EWMA (`:294-328`), then applies
  reviewed haul orders via `applyPendingHaulReviews` (`:330`, `:340-365`).
- **It reads the post-delegation state.** Because delegation stamps `status: 'failed'` at
  `delegation.ts:607-613` before `:530`, the performance fold sees the failed task with quality 0
  (`worker-performance.ts:299-300`) and increments `incidentCount` (`:324-326`). The order is a
  data dependency, not just textual position.
- `delegationQuality` (`:62-78`) and `workerPerformanceTier` (`:42-50`) are exposed through
  `tools/registry/labor-performance.ts#laborPerformanceToolEntries` (`get_worker_performance`,
  `coach_worker`, `warn_worker`, `set_autonomy_policy`) and feed
  `runner/conduct.ts#deriveConductProfile` as `delegationQualityPct` (`conduct.ts:427`).
- The labour system precedes the finance system in `tick.ts#CANONICAL_SYSTEM_ORDER` (`labor` at
  index 9, `finance` at 13), so the performance pass settles before finance close each Night.

## Gaps

- The inner order is encoded only as source order. No ordered constant exports it, no assertion
  checks it, and no committed test pins the delegation→reliability→performance sequence (the
  committed order test covers `CANONICAL_SYSTEM_ORDER`, `tests/unit/engine/tick.test.ts:73-92`,
  and `agent-readiness-v2-p2-crossfile.test.ts:412-428`). A reorder inside this helper would change
  hashes and payroll inputs without failing a test.

## Fix

- Export a `NIGHT_DOMAIN_PASS_ORDER` array in `labor-system.ts`, drive `runNightDomainPasses` from
  it (or assert against it), and add a committed test pinning `indexOf('advanceDelegationNight') <
  indexOf('advanceWorkerPerformanceNight')` plus a Night state with a freshly failed task showing
  the `incidentCount` bump before finance close.

## Evidence

source-verified; committed-artifact for the top-level order only.
