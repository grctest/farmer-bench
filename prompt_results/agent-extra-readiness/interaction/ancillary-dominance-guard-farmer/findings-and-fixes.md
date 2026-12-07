# Findings and fixes

Ranked by severity. Every finding cites a file/symbol with its live-caller chain. No runtime probe was run (runtime not re-probed); all are source-verified.

## ADG-H1 (High) — `accept_custom_job` has no cumulative per-phase cap

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/custom-job-market.ts:411-415` (`acceptCustomJob`), called from `accept_custom_job` in `src/farmbench/tools/registry/market-channels.ts`.
- **Why:** The handler computes `cappedAncillaryIncomeCents(grossCents, phase)` and `min(capped, seasonRemaining)` per call but keeps no `recordedThisPhase` counter. `record_ancillary_income` does keep one (`finance.ts:2571-2589`). Repeating `accept_custom_job` in the same phase therefore collects up to the full phase cap on every call, defeating the per-phase cap that `lat.md/enterprise-economics.md:13` promises.
- **Exact fix:** Persist `phaseIncomeCents`/`capYearIndex`/`capDay`/`capPhase` on `CustomJobMarketState` and bound `revenueCents` by `phaseCap - alreadyRecorded` (mirroring `finance.ts:2578-2589`), resetting when day/phase/season changes.
- **Regression scenario:**
  - Positive: two accepted jobs in one afternoon sum to at most `PHASE_CAP_CENTS.afternoon` (9,000).
  - Negative: a third same-phase job still settles its ledger field-effect and returns `OK` with `recordedCents: 0`, not a rejection.

## ADG-H2 (High) — two independent season-cap ledgers

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/custom-job-market.ts:393-404` vs `src/farmbench/tools/registry/finance.ts:2563-2565`.
- **Why:** `acceptCustomJob` derives season income from its own `jobs.settled` rows, while `record_ancillary_income` derives it from `state.extendedSystems.ancillary.incomeCents`. Neither reads the other, so total ancillary income across both live paths can exceed `SEASON_ANCILLARY_CAP_CENTS` (4,000,000) by up to one full ceiling each. The doc calls the ceiling "the guarantee that off-farm work remains a buffer, not a strategy" (`ancillary-income.ts:28-33`).
- **Exact fix:** Make one shared season-cap authority (e.g. the `extendedSystems.ancillary` seam) read and written by both paths, and have `acceptCustomJob` use `seasonAncillaryRemainingCents` over that shared total.
- **Regression scenario:**
  - Positive: spending 3,000,000 via `record_ancillary_income` leaves 1,000,000 for `accept_custom_job`.
  - Negative: once the shared total reaches the ceiling, both paths settle `OK` with zero recorded income rather than one path minting another 4,000,000.

## ADG-M1 (Medium) — dominance guard is an advisory flag, not a gate

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/ancillary-income.ts:187-197` (`ancillaryDominanceGuard`) → `src/farmbench/tools/registry/finance.ts:2566-2589`.
- **Why:** `dominanceBlocked` (`finance.ts:2582-2583`) never changes the result code or the ledger; the actual bound is the `Math.min(...)` at `finance.ts:2585-2589`. The function named as the guard only produces a boolean used for a notice. A helper whose effect cannot change a decision is the defect the brief calls out.
- **Exact fix:** Either make `ancillaryDominanceGuard` the single gate that computes the allowed amount (return `{ allowedCents, blocked }`) and have the handler post `allowedCents`, or rename it to `ancillaryDominanceWarning` and document it as advisory.
- **Regression scenario:**
  - Positive: at exactly the phase cap with remaining headroom, income still posts and only a warning is recorded.
  - Negative: when remaining headroom is zero, the guard returns `blocked` and the handler reports it explicitly instead of silently posting zero.

## ADG-M2 (Medium) — dominance notice is inverted and the fully-capped call is silent

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/finance.ts:2649-2669`, `2758-2775`.
- **Why:** The `ANCILLARY_DOMINANCE` notice is appended only when `dominanceTripped && !dominanceBlocked && alreadyRecorded === 0`. The case the message describes ("further capped work earns nothing this phase or season") is exactly `dominanceBlocked`, which is excluded. Additionally the fully-capped, zero-cost early return (`finance.ts:2649-2669`) posts no ledger entry and no notice, so the agent sees `OK` with `recordedCents: 0` and no explanation.
- **Exact fix:** Emit the notice when `dominanceBlocked` is true (or when `recordedCents < grossCents`), including `remainingPhaseCapCents` and `remainingSeasonCapCents`, on both the early-return and settlement paths.
- **Regression scenario:**
  - Positive: a partially capped call posts cash and emits one notice with the remaining headroom.
  - Negative: repeated fully-capped calls emit at most one deduplicated notice per day and never a `rejected` status.

## ADG-M3 (Medium) — owner-hour capacity is bypassed for custom work

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/finance.ts:2540-2552`.
- **Why:** `ownerHours` defaults to `units + offFarmHours`, but `ownerHourConflict` is only checked when `input['ownerHours'] !== undefined || offFarmHours > 0`. A pure custom-work call (no `ownerHours`, `offFarmHours = 0`) skips the check entirely, even though `lat.md/community-welfare.md:73-77` says owner hours constrain work. The check is also per-call, not cumulative across calls in a day.
- **Exact fix:** Run `ownerHourConflict(ownerHours, OWNER_ANCILLARY_HOURS_AVAILABLE)` unconditionally using the computed default, and accumulate worked owner hours per day in state so repeated calls share the 12-hour budget.
- **Regression scenario:**
  - Positive: a custom job whose implied hours fit within 12 settles.
  - Negative: a job implying more than the remaining daily owner hours returns `CAPACITY_EXCEEDED` without posting.

## ADG-L1 (Low) — observation omits phase cap, headroom and strike status

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-views.ts:1310-1331` (`buildObservation` customHire slice).
- **Why:** The slice exposes only season remaining room and only when offers exist; there is no phase cap/headroom and no strike/lock status. The agent cannot orient before acting, contrary to stage 1's intent.
- **Exact fix:** Add `phaseCapCents`, `remainingPhaseCapCents`, and a `phaseLock` summary (from `SessionOperatorTelemetry.phaseLocks` or the session failure counts) to the slice, and emit it even when `offers` is empty.
- **Regression scenario:**
  - Positive: after one capped call, the next observation shows reduced phase headroom.
  - Negative: a locked call key is reported as locked in observation rather than discovered only by retrying.
