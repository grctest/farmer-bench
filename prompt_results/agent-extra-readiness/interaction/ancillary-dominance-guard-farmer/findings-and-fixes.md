# Findings and fixes

Severity-ranked findings for the ancillary-dominance guard lens. Evidence classes: `source-verified`, `runtime-probed` (seed 1, public dispatcher), `artifact`.

## AG-01 — Medium: observation omits ancillary offers and cap headroom

- **Severity:** Medium
- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`slices.customHire`); `src/farmbench/engine/finance.ts#publishedCustomWorkOffers`; `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers`.
- **What is wrong:** the observation slice reads `finance.ts#publishedCustomWorkOffers` (only `custom_offer:` rows), so a normal seed-1 farm with three neighbour offers has `sales.customHire === null` and no cap/headroom readout. When a posted offer exists, `customHire.capCents` is `null` before the first ancillary call and only then becomes the remaining *season* cap; the phase cap (`6000/9000/4500`) and remaining phase headroom are never surfaced before the agent acts.
- **Live-caller chain:** `buildObservation` → `buildSalesObservationSlices` → `observed slices.customHire` (only if `offers.length > 0`). `quote_custom_job` uses the other enumerator, `custom-job-market.ts#publishedCustomJobOffers`.
- **Observed result:** seed-1 fresh observation `sales` keys `saleableLots, gradeDiscountLadder, assetSales, elevator` (no `customHire`), while `quote_custom_job {}` returned 3 neighbour offers. With a posted offer, `customHire.capCents: null` before any call and `3994000` after one call.
- **Fix:** in `buildSalesObservationSlices`, build offers from `custom-job-market.ts#publishedCustomJobOffers` (or expose both `neighbour` and `posted` groups) and always emit an ancillary block:
  `{phase, phaseCapCents, recordedThisPhaseCents, remainingPhaseCapCents, seasonIncomeCents, seasonCapCents, remainingSeasonCapCents}`.
  Keep `customHire` present even when no offer exists so the cap is always visible.

## AG-02 — Medium: `remainingPhaseCapCents` is reported pre-call

- **Severity:** Medium
- **Where:** `src/farmbench/tools/registry/finance.ts` `record_ancillary_income` (`remainingCap` at the cap computation, returned as `remainingPhaseCapCents` on lines ~3255, 3352, 3438).
- **What is wrong:** `remainingCap = Math.max(0, capCents - alreadyRecorded)` is computed before the call, but the response field is named `remainingPhaseCapCents`, while the sibling `remainingSeasonCapCents` is computed after the call (`seasonAncillaryRemainingCents(seasonAfter)`). After a call that consumes the full cap, the agent is told there is still `6000` left in the phase.
- **Live-caller chain:** `record_ancillary_income` → `phaseAncillaryCapCents` / `seasonAncillaryRemainingCents` → result `data`.
- **Observed result:** seed-1 morning call gross 16,000 → `recordedCents: 6000`, `phaseCapCents: 6000`, `remainingPhaseCapCents: 6000`, `seasonIncomeCents: 6000`, `remainingSeasonCapCents: 3994000`; cash +6000. True phase remaining is 0.
- **Fix:** return `remainingPhaseCapCents: Math.max(0, remainingCap - recordedCents)` (post-call), or rename the existing field to `phaseCapBeforeCents` and add the post-call field. Add a unit assertion that the post-call remaining equals `cap - recordedThisPhaseCents`.

## AG-03 — Medium: custom-work call bypasses the owner-hour bound when `ownerHours` is omitted

- **Severity:** Medium
- **Where:** `src/farmbench/tools/registry/finance.ts` `record_ancillary_income` (owner-hours gate: `const ownerHours = numberArg(input, 'ownerHours', units + offFarmHours); if ((input['ownerHours'] !== undefined || offFarmHours > 0) && ownerHourConflict(...))`).
- **What is wrong:** for a custom-work-only call (no `offFarmHours`, no explicit `ownerHours`), the guard condition is false even though `ownerHours` defaults to `units + offFarmHours`. A 20-unit job (20 owner hours at 1 h/unit) is therefore accepted; `lat.md/community-welfare.md#Owner work capacity` says ancillary work must respect finite owner hours, and `custom-job-market.ts#acceptCustomJob` derives hours unconditionally with `customJobOwnerHours`.
- **Live-caller chain:** `record_ancillary_income` → `ownerHourConflict(ownerHours, OWNER_ANCILLARY_HOURS_AVAILABLE = 12)`.
- **Observed result:** seed-1 20-unit posted offer (`custom_offer:bigjob:4000:20:0`) with a completed harvest order and no `ownerHours` → `OK`, `recordedCents: 6000`; adding `ownerHours: 20` → `CAPACITY_EXCEEDED {ownerHours: 20, ownerHoursAvailable: 12}`.
- **Fix:** make the check unconditional for custom work: `if (ownerHourConflict(ownerHours, ownerHoursAvailable)) return …` using the already-defaulted `ownerHours` (as `custom-job-market.ts` does), and run it for both wage-only and custom-work calls.

## AG-04 — Low: dominance guard is advisory; notice fires on the cap-consuming call

- **Severity:** Low
- **Where:** `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`; callers `registry/finance.ts` (`dominanceTripped` / `dominanceBlocked`) and `diversified-enterprises.ts#hostAgritourism`; notice emission in `record_ancillary_income`.
- **What is wrong:** the exported "guard" only returns a boolean that drives a response flag and a notice; the actual stop is the `Math.min(capped.incomeCents, remainingCap, remainingSeasonCap)` truncation. The notice is emitted only when `dominanceTripped && !dominanceBlocked && alreadyRecorded === 0`, i.e. on the call that earns the cap, not on later blocked calls that earn zero.
- **Live-caller chain:** `record_ancillary_income` and `hostAgritourism` are the only production callers.
- **Observed result:** seed-1 call 1 `dominanceTripped: true, dominanceBlocked: false` (cash +6000, notice emitted); calls 2–4 `dominanceTripped: true, dominanceBlocked: true`, `recordedCents: 0`, no new notice. Season-boundary probe: `recordedCents: 1000` then `0`.
- **Fix:** make `ancillaryDominanceGuard` return a structured `{blocked, reason}` and branch the handler on it, or document it as a threshold predicate. Emit `NOTICE-ANCILLARY-DOMINANCE-*` on `dominanceBlocked` calls so the agent sees the consequence when income stops.

## AG-05 — Low: committed 365-day artifact never exercises the ancillary cap

- **Severity:** Low
- **Where:** `src/farmbench/runner/scripted-day-loop.ts` (daily `record_ancillary_income` at `offFarmHours: 1`, `wageCentsPerHour: 8_500`); `docs/reference/scripted-year-baseline.json`.
- **What is wrong:** the seed-1 365-day scripted year earns 8,500/day in the afternoon (cap 9,000) and 3,102,500 over the year (season cap 4,000,000). The committed year therefore proves the mechanic does not break a year, but never exercises the phase or season cap. Cap evidence is confined to the one-step `custom_hire` mechanic scenario and the seed-3 `57-custom-hire-farmer` lens.
- **Live-caller chain:** `runScriptedFarmYears` → `scripted-day-loop.ts` daily ancillary call; `runSalesMechanicScenario('custom_hire')` → `record_ancillary_income`.
- **Observed result:** baseline `mechanicScenarios[custom_hire]` `targetValueFlowCents: 6000`; baseline seed-1 year `terminalNavCents: 12,064,668`, profit `-23,045,970`; our seed-1 `runSalesMechanicScenario` reproduction returned `targetValueFlowCents: 6000`, `ledgerBalanced: true`.
- **Fix:** add a scripted/lens scenario that calls `record_ancillary_income` above the phase cap every day and asserts the phase cap, the season ceiling, `ledgerBalanced: true` and no `LIMIT_REACHED`; publish its reference entry.

## AG-06 — Low: `customHire.capCents` is the remaining season cap and is null before the first call

- **Severity:** Low
- **Where:** `src/farmbench/engine/observe-views.ts` `slices.customHire` (`capCents`); `src/farmbench/engine/observe.ts` `SalesObservation.customHire`.
- **What is wrong:** the field named `capCents` is `seasonAncillaryRemainingCents(ancillary.incomeCents)` — a *remaining* headroom, not a cap — and returns `null` whenever `extendedSystems.ancillary` is absent (i.e. before the first ancillary call), so the agent sees no cap at all before acting. The observation offer list also omits `hoursPerUnit`/`deadlineDay`.
- **Live-caller chain:** `buildObservation` → `buildSalesObservationSlices` → `customHire` (only when `publishedCustomWorkOffers` is non-empty).
- **Observed result:** with a posted offer: `customHire: {offers:[…], buyerStanding:50, capCents:null}` before the call; after one call `capCents:3994000`.
- **Fix:** rename to `remainingSeasonCapCents`, add `seasonCapCents` and, when the seam is absent, return `seasonCapCents: 4_000_000` and `remainingSeasonCapCents: 4_000_000`; include `hoursPerUnit` and `deadlineDay` per offer.

## Positives verified (no defect found)

- The suspected "cap classified as rejection → three-strike lockout" seam is **not present**: capped calls return `OK`, increment no failure count and do not lock (seed-1 probe: 4 identical capped calls, 0 failures, 0 locks).
- Capped calls post real cash through balanced ledger postings on all three settlement paths (`record_ancillary_income`, `accept_custom_job`, `host_agritourism`).
- The documented helpers (`ancillaryDominanceGuard`, `cappedAncillaryIncomeCents`, `phaseAncillaryCapCents`, `seasonAncillaryRemainingCents`, `ownerHourConflict`, `offFarmWageCents`, `ancillaryIncomeCents`) all have live production callers; none is dead.
- The phase and season caps are shared across routes through `extendedSystems.ancillary` and re-checked by `state/invariants-extra.ts#assertAncillaryAndLabourSeams`.

## Implementation status (2026-12-31)

All six findings are addressed, plus one seam found while implementing (blocked wage calls accumulating three-strike locks). Verification lives in `tests/unit/engine/ancillary-dominance-guard.test.ts` (new, 8 tests) and the existing ancillary/custom-hire suites.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| AG-01 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`buildSalesObservationSlices` now builds `slices.customHire` from `publishedCustomJobOffers` and always emits an `ancillary` block); `src/farmbench/engine/observe.ts` (`SalesObservation.customHire` type) | `ancillary-dominance-guard.test.ts` "fresh observation publishes the ancillary cap and neighbour offers before any call"; `custom-hire-operator-tools.test.ts` observation test; `p0-observation-exposure.test.ts` custom-hire test |
| AG-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/finance.ts` `record_ancillary_income` returns `remainingPhaseCapCents: Math.max(0, remainingCap - recordedCents)` plus `phaseCapBeforeCents` in every OK branch | `ancillary-dominance-guard.test.ts` "capped wage calls report post-call phase headroom..." and "a fixed-seed day records every phase cap" |
| AG-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/finance.ts` `record_ancillary_income` owner-hour gate is now unconditional on the defaulted `ownerHours`; refusal carries `reason: 'owner_hours'` | `ancillary-dominance-guard.test.ts` "custom work without ownerHours still enforces the owner-hour ceiling" (`CAPACITY_EXCEEDED`, ownerHours 20) |
| AG-04 | Low | Implemented and verified | `src/farmbench/engine/ancillary-income.ts` new `ancillaryDominanceVerdict` (structured `{tripped, blocked, reason}`) and exported `PHASE_CAP_CENTS` / `phaseAncillaryCapSummary`; `src/farmbench/engine/custom-job-market.ts` `acceptCustomJob` and `registry/finance.ts` both branch on the verdict; dominance notice emitted on cap-consuming and blocked calls; explicit `settlement: 'settled' | 'capped' | 'blocked_by_cap'` and `dominanceReason` fields | `ancillary-dominance-guard.test.ts` blocked-custom and season-ceiling tests; `waste-rumour-ancillary.test.ts`; `p1-enterprise-arbitration.test.ts` dominance test |
| AG-05 | Low | Implemented and verified (fixed-seed regression) | New end-to-end fixed-seed seed-1 phase walk and season-boundary tests; committed `docs/reference/scripted-year-baseline.json` intentionally not regenerated (golden regeneration is out of scope), so the committed 365-day artifact still earns below the cap — comparability unchanged (hash/values untouched) | `ancillary-dominance-guard.test.ts` "a fixed-seed day records every phase cap and stays balanced" (6000/9000/4500, ledger balanced, 0 locks) and season ceiling test |
| AG-06 | Low | Implemented and verified | `observe-views.ts` / `observe.ts`: `customHire` always present; offers carry `service`, `source`, `hoursPerUnit`, `ownerHours`, `deadlineDay`, `deadlineYearIndex`, and per-offer `enablingTool` (neighbour → `accept_custom_job`, posted → `record_ancillary_income`); added `seasonCapCents`, `remainingSeasonCapCents`, and legacy `capCents` is now always the remaining season headroom (never null); `ancillary` block carries phase, caps, recorded, remaining, season income and dominance status | Same fresh-observation test; `p0-observation-exposure.test.ts`; `_elysia/app/tests/observation.test.ts` |
| New seam (strike on blocked wage call) | Medium | Implemented and verified | `src/farmbench/tools/registry-types.ts` `INFORMATIONAL_TOOL_RESULT_CODES` includes `ANCILLARY_DOMINANCE`, so a refused zero-headroom wage call is a success-status boundary outcome and does not accumulate `failureCounts` / `lockedCalls` | `ancillary-dominance-guard.test.ts` "repeated blocked wage calls never accumulate strikes or lock out" (4 blocked calls → 0 failures, 0 locks) |

Intentional behaviour changes:

- `sales.customHire` is always published (with an `ancillary` cap block) even when no offers exist, and now enumerates neighbour offers as well as posted ones. `customHire.capCents` is always a number (remaining season headroom) instead of `null` before the first call.
- A custom-work call with `units + offFarmHours > 12` now returns `CAPACITY_EXCEEDED` even when the caller omits `ownerHours`.
- `ANCILLARY_DOMINANCE` stays the handler code for a wage-only call past the cap (per custom-hire-operator-farmer F26-25) but maps to an informational tool status so repeated capped calls cannot trigger `LIMIT_REACHED`.
