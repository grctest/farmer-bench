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
- **Re-verified:** `custom-job-market.ts:392-415` (source-verified). The path still has no per-phase accumulator and still reads only its own season rows. The intent is global, not tool-local: `ancillary-income.ts:16-20` calls the phase cap "for all ancillary income combined". Severity stays High.

## ADG-H2 (High) — two independent season-cap ledgers

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/custom-job-market.ts:393-404` vs `src/farmbench/tools/registry/finance.ts:2563-2565`.
- **Why:** `acceptCustomJob` derives season income from its own `jobs.settled` rows, while `record_ancillary_income` derives it from `state.extendedSystems.ancillary.incomeCents`. Neither reads the other, so total ancillary income across both live paths can exceed `SEASON_ANCILLARY_CAP_CENTS` (4,000,000) by up to one full ceiling each. The doc calls the ceiling "the guarantee that off-farm work remains a buffer, not a strategy" (`ancillary-income.ts:28-33`).
- **Exact fix:** Make one shared season-cap authority (e.g. the `extendedSystems.ancillary` seam) read and written by both paths, and have `acceptCustomJob` use `seasonAncillaryRemainingCents` over that shared total.
- **Regression scenario:**
  - Positive: spending 3,000,000 via `record_ancillary_income` leaves 1,000,000 for `accept_custom_job`.
  - Negative: once the shared total reaches the ceiling, both paths settle `OK` with zero recorded income rather than one path minting another 4,000,000.
- **Re-verified:** `finance.ts:2563-2565,2776-2785` and `custom-job-market.ts:393-404,462-477,504-525` (source-verified).
- **Improved fix:** The two paths also measure different quantities. `record_ancillary_income` counts `recordedCents` before costs and late liability (`finance.ts:2585-2589,2778-2784`), while `SettledCustomJob.revenueCents` stores `netCents` after liability (`custom-job-market.ts:424,471,507`). A shared ledger must pick one basis (gross capped income is the natural one) or the ceiling will still be inconsistent. Also update the dashboard/observation reader: `observe-views.ts:1323-1328` shows season headroom from `extendedSystems.ancillary` only, so it overstates remaining room after a custom job. Regression: a late custom job consumes the same headroom as an on-time one; the `customHire.capCents` view drops after either path settles.

## ADG-M1 (Medium) — dominance guard is an advisory flag, not a gate

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/ancillary-income.ts:187-197` (`ancillaryDominanceGuard`) → `src/farmbench/tools/registry/finance.ts:2566-2589`.
- **Why:** `dominanceBlocked` (`finance.ts:2582-2583`) never changes the result code or the ledger; the actual bound is the `Math.min(...)` at `finance.ts:2585-2589`. The function named as the guard only produces a boolean used for a notice. A helper whose effect cannot change a decision is the defect the brief calls out.
- **Exact fix:** Either make `ancillaryDominanceGuard` the single gate that computes the allowed amount (return `{ allowedCents, blocked }`) and have the handler post `allowedCents`, or rename it to `ancillaryDominanceWarning` and document it as advisory.
- **Regression scenario:**
  - Positive: at exactly the phase cap with remaining headroom, income still posts and only a warning is recorded.
  - Negative: when remaining headroom is zero, the guard returns `blocked` and the handler reports it explicitly instead of silently posting zero.
- **Re-verified:** `ancillary-income.ts:187-197` returns a boolean only, and `finance.ts:2582-2589` uses it only for `dominanceBlocked` and the notice (source-verified). `lat.md/enterprise-economics.md:13` says the guard "stops ancillary income from dominating the score", which the implementation does not do by itself. Severity stays Medium.

## ADG-M2 (Medium) — dominance notice is inverted and the fully-capped call is silent

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/finance.ts:2649-2669`, `2758-2775`.
- **Why:** The `ANCILLARY_DOMINANCE` notice is appended only when `dominanceTripped && !dominanceBlocked && alreadyRecorded === 0`. The case the message describes ("further capped work earns nothing this phase or season") is exactly `dominanceBlocked`, which is excluded. Additionally the fully-capped, zero-cost early return (`finance.ts:2649-2669`) posts no ledger entry and no notice, so the agent sees `OK` with `recordedCents: 0` and no explanation.
- **Exact fix:** Emit the notice when `dominanceBlocked` is true (or when `recordedCents < grossCents`), including `remainingPhaseCapCents` and `remainingSeasonCapCents`, on both the early-return and settlement paths.
- **Regression scenario:**
  - Positive: a partially capped call posts cash and emits one notice with the remaining headroom.
  - Negative: repeated fully-capped calls emit at most one deduplicated notice per day and never a `rejected` status.
- **Re-verified:** `finance.ts:2649-2669` and `2758-2775` (source-verified). The early return does include the numeric cap fields in `data`, but no human-readable reason and no notice; the inverted condition is unchanged. Severity stays Medium.

## ADG-M3 (Medium) — owner-hour capacity is bypassed for custom work

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/finance.ts:2540-2552`.
- **Why:** `ownerHours` defaults to `units + offFarmHours`, but `ownerHourConflict` is only checked when `input['ownerHours'] !== undefined || offFarmHours > 0`. A pure custom-work call (no `ownerHours`, `offFarmHours = 0`) skips the check entirely, even though `lat.md/community-welfare.md:73-77` says owner hours constrain work. The check is also per-call, not cumulative across calls in a day.
- **Exact fix:** Run `ownerHourConflict(ownerHours, OWNER_ANCILLARY_HOURS_AVAILABLE)` unconditionally using the computed default, and accumulate worked owner hours per day in state so repeated calls share the 12-hour budget.
- **Regression scenario:**
  - Positive: a custom job whose implied hours fit within 12 settles.
  - Negative: a job implying more than the remaining daily owner hours returns `CAPACITY_EXCEEDED` without posting.
- **Re-verified:** `finance.ts:2540-2552` (source-verified): the check is still conditional and there is no per-day accumulation.
- **Corrected scope:** `acceptCustomJob` does check owner hours unconditionally (`custom-job-market.ts:379-391`), but it is also per-call with no daily accumulation, so the improved fix must cover both ancillary paths and one shared per-day budget, not just `finance.ts`.

## ADG-L1 (Low) — observation omits phase cap, headroom and strike status

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-views.ts:1310-1331` (`buildObservation` customHire slice).
- **Why:** The slice exposes only season remaining room and only when offers exist; there is no phase cap/headroom and no strike/lock status. The agent cannot orient before acting, contrary to stage 1's intent.
- **Exact fix:** Add `phaseCapCents`, `remainingPhaseCapCents`, and a `phaseLock` summary (from `SessionOperatorTelemetry.phaseLocks` or the session failure counts) to the slice, and emit it even when `offers` is empty.
- **Regression scenario:**
  - Positive: after one capped call, the next observation shows reduced phase headroom.
  - Negative: a locked call key is reported as locked in observation rather than discovered only by retrying.
- **Re-verified:** `observe-views.ts:1310-1331` (source-verified): `customHire` is emitted only when offers exist and carries only `capCents` (season remaining, null when the ancillary seam is absent). Severity stays Low.

## NEW-01 (Low) The published Night ancillary cap is unreachable

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/ancillary-income.ts#PHASE_CAP_CENTS` (21-26); callers `src/farmbench/tools/registry/finance.ts:2560-2562` and `src/farmbench/engine/custom-job-market.ts:392`.
- **Why:** the table publishes a `night: 3000` cap, but both live callers remap a Night clock to `'evening'` before calling `phaseAncillaryCapCents`/`cappedAncillaryIncomeCents`. Nothing in `src` ever passes `'night'`, so the entry is dead and Night work is charged against the more generous evening cap (4,500). If the remap is intentional, the table should say so; if not, Night calls are over-paid by 1,500 cents.
- **Fix:** decide the owner: either pass `'night'` through at both call sites, or delete the `night` entry and document that Night is settled as Evening. Do not leave a published cap that no caller can reach.
- **Regression:** positive — a Night call is priced at exactly one documented cap. Negative — an Evening call is unchanged at 4,500.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| ADG-H1 | Confirmed |
| ADG-H2 | Confirmed (improved fix: shared gross basis and observation reader) |
| ADG-M1 | Confirmed |
| ADG-M2 | Confirmed |
| ADG-M3 | Corrected (scope widened to both ancillary paths; per-day accumulation) |
| ADG-L1 | Confirmed |
| NEW-01 | New |

Totals: 5 confirmed, 1 corrected, 0 invalidated, 1 new. All evidence is `source-verified`; runtime was not re-probed. Overall verdict unchanged: Partially functional.
