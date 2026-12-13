# Findings and fixes

## Resolved since prior audit

The older run in this folder was read from git history as historical evidence and re-checked in current source:

| Prior id | Status | Current evidence |
|---|---|---|
| F-01 deep-compaction carryover alert discloses an unapplied decay | **Still open** | [[src/farmbench/engine/soil-grading.ts#deepCompactionCarryover]] computes `carried` (`soil-grading.ts:200-208`) while the only `FieldState.deepCompaction` writers remain tillage paths; [[src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts]] still labels the result `basis: 'persisted-state'`, `settlementInput: true` (now F1). |

Two new Low findings were added for boundary auditability.

## Critical

None.

## High

None.

## Medium

None.

## Low

### F1 — Deep-compaction carryover alert discloses a decay that persisted state never applies

- **Where**: [[src/farmbench/engine/soil-grading.ts#deepCompactionCarryover]] (`soil-grading.ts:158-215`, `DEEP_COMPACTION_ANNUAL_PERSISTENCE = 0.9` at `:145`), [[src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts]] (`observe-alerts.ts:2570-2605`).
- **Caller chain**: observation → `deepCompactionCarryoverAlerts` → `deepCompactionCarryover`; settlement reads `FieldState.deepCompaction` directly in [[src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor]] (`:548`) and [[src/farmbench/engine/scoring.ts#computeNav]] (`scoring.ts:643`).
- **Persisted before/after**: before, `deepCompaction = current`; after rollover, still `current` because no Night pass writes the carried factor (grep finds only tillage writers such as `crop-operations.ts:1933`).
- **Ledger/NAV effect**: none directly (NAV reads the undecayed field), but the alert claims a settlement input at a value the settlement never uses, so operator-visible and settled degradation disagree.
- **Evidence class**: source-verified.
- **Fix**: choose one authority. Either apply the carry in a year-boundary Night pass (`deepCompaction = deepCompactionCarryover(...).carried`) so alert and settlement agree, or disclose the actual persisted value and stop labelling the projection `settlementInput: true`. Do not leave a disclosed 10%/year decay with no writer.
- **Positive regression**: `deepCompaction = 0.8` at day 364, roll to day 1 → the value read by `soilGradingQualityFactor` equals the alert value (both 0.72 under apply, or both 0.8 under disclose-only).
- **Negative regression**: tillage on a 0.8 field → bounded relief, alert reports the new value, no double application of annual persistence and tillage relief.

### F2 — Herd disease countdown has no absolute until stamp

- **Where**: [[src/farmbench/engine/state/herd-care-state.ts#HerdDiseaseState]] (`herd-care-state.ts:77-88`).
- **Detail**: `daysRemaining` is relative; the absolute anchor is the paired `HealthEpisodeState.startedYearIndex`. Source shows one decrement per pass (`livestock-disease.ts:212`) and clear at ≤0 (`:256-258`), so no double-decrement or silent clear is supported; the gap is auditability across a boundary.
- **Ledger/NAV effect**: none directly; a boundary mishap would be hard to detect from state.
- **Evidence class**: source-verified (shape); boundary behaviour reasoned.
- **Fix**: add `untilYearIndex`/`untilDay` or assert the episode link, plus an invariant.
- **Positive regression**: disease across day 365 keeps a monotone countdown and quarantine active.
- **Negative regression**: cured herd → quarantine cleared.

### F3 — Absent `NoticeState.yearIndex` is defaulted differently by different readers

- **Where**: [[src/farmbench/engine/state/record-state.ts#NoticeState]] declares `yearIndex: number` (required), but readers fall back: `observe-alerts.ts:348,356` uses the previous observation date, `compliance.ts:892` uses `state.clock.yearIndex`, `community.ts:1278` uses `0`, and `insurance-engine.ts:1002` requires exact equality.
- **Detail**: a legacy or restored notice missing the field can read as current-year in one view, year-zero in another and non-matching in the insurance gate. This is the stale-alert laundering the contract warns about, limited to legacy data.
- **Ledger/NAV effect**: an insurance claim block could be missed if the notice lacks the field; the compliance violation could be stamped with the wrong year.
- **Evidence class**: source-verified (fallback lines); reachability needs legacy/corrupt state.
- **Fix**: reject notices without `yearIndex` at the persistence boundary (invariant), or migrate them once to an explicit year; never default to the current clock.
- **Positive regression**: a notice missing `yearIndex` is rejected/migrated, and every reader sees the same year.
- **Negative regression**: a normal current-year notice behaves as today.
