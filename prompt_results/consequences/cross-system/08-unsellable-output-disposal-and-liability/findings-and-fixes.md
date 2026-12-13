# Findings and fixes

Severity-ranked. All are **source-verified** in the current tree; none is runtime-probed. Dynamic ids are state-derived (`L-*`, `H-*`).

Counts: **2 Medium, 2 Low.**

## F08-01 (Medium) Waste-inspection standing hit is computed and displayed but never persisted

- Exact source: `src/farmbench/engine/waste-system.ts#wasteStandingHit` (448-453), `#wasteInspectionOutcome` (1052-1090, `standingHit` at 1078); consumers `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (411-490, notice at 480-490) and `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (683-727, notice at 709-727).
- Caller chain: Night scheduler → `runNightAutomations` → `advanceWasteInspectionNight`; Night finance → `advanceWasteNightTick`. Both compute the seeded inspection and post only the liability fine (`payOrAccrue`), then write a notice containing the standing number.
- Persisted before/after: before, the inspected farm's `community` standing/`reputation` for the regulator is X; after the inspection, still X. The notice merely claims `standing <hit>`. No writer (`adjustNeighbourStanding`, `adjustReputation`, `recordViolationReputation`) is called with the outcome.
- Ledger effect: the fine posts (fines debit / cash-or-payable credit); the standing consequence does not.
- Why it matters: the prompt requires the standing hit to reach state; today it is prose in a notice. `regulatorComplianceFactor` (`buyer-standing.ts`) is designed to carry regulator standing into buyer terms, so the missing write also removes a downstream economic consequence.
- Exact fix: after the inspection posts, apply the hit once per inspection stamp through the existing authority, e.g. `adjustReputation(state, COUNTERPARTY.regulator, -outcome.standingHit, 'violation: waste inspection')` (the regulator path already de-duplicates one hit per violation kind per day through `violationMarks`), or `adjustNeighbourStanding` if the neighbour is the intended party. Keep the notice as a disclosure only.
- Positive regression: a clean inspection (no missed duty, no spill) leaves standing unchanged and posts no fine.
- Negative regression: with one uncontained reportable spill, the inspected farm's regulator score drops by exactly `wasteStandingHit(1)` once, even if the Night pass is re-run for the same day; a re-run posts no second hit or fine.

## F08-02 (Medium) Spill liability posts once per spill per crop year, not per tick as documented

- Exact source: `src/farmbench/engine/waste-system.ts#wasteLiabilityStamp` (270-275) keys only `spillId` and `yearIndex`; used at 523-524 in `advanceWasteNightTick`; `WASTE_NIGHT_LIABILITY_CAP_CENTS` is documented as a per-tick cap (237-243) and the notice says `cap ... c/tick` (568). `wasteNightLiabilityAccrualCents` is called with `alreadyPostedCents: 0` (528).
- Caller chain: Night finance → `advanceWasteNightTick` → for each uncontained reportable spill: skip if the year stamp exists → compute accrual → post once keyed `spill-penalty:<spillId>:<yearIndex>`.
- Persisted before/after: before, spill `SP-n` uncontained, `applications` has no stamp for the year; after the first Night, the stamp exists and a posting of `min(50,000, penalty)` is booked. Every later Night in the same year posts nothing, even though the spill remains uncontained; year +1 posts the full capped amount again.
- Ledger effect: fines debit / cash credit, once per year.
- Why it matters: an ignored spill costs at most one cap per year instead of accruing each Night; the documented per-tick cap and the "less what already posted" convergence are not implemented. The penalty for a long-lived spill is understated.
- Exact fix: include the absolute day in the stamp (`waste_liability_posted:<spillId>:<yearIndex>:<day>`), compute `alreadyPostedCents` by summing prior `spill-penalty:<spillId>` postings, and pass it to `wasteNightLiabilityAccrualCents`, so each Night posts the next bounded slice and the total converges to `pollutionLiabilityCents` without exceeding it.
- Positive regression: a spill contained on the same day accrues at most one bounded slice and then nothing.
- Negative regression: a spill left uncontained for five Nights posts five bounded slices (each ≤ 50,000 c), their sum ≤ the full rider-netted penalty, and replaying any Night posts no duplicate.

## F08-03 (Low) Waste Night dead-stock check uses the midpoint deadline, not the herd's condition severity

- Exact source: `src/farmbench/engine/waste-system.ts:662` calls `deadStockDeadlineHours(0.5)` inside `advanceWasteNightTick`; the state-derived `deadStockConditionSeverity` (341-356) is used instead by `predation.ts#deadStockDisposalGate` (845), `livestock-husbandry.ts` (1502, 1581) and `observe-views.ts` (1166).
- Persisted before/after: no state field changes; the detection verdict differs. For a herd with disease severity 1 the lawful window is 72 h, but the waste path flags at 48 h; for a healthy herd (severity 0, 24 h window) it treats 40 h as compliant.
- Ledger effect: a premature or delayed inspection duty charge (`dead_stock` band 22,000 c).
- Exact fix: for the herd that owns the oldest undisposed death, call `deadStockConditionSeverity({ healthPct, diseaseSeverity })` and pass it to `deadStockDeadlineHours`.
- Positive regression: a healthy herd disposed within 24 h is never flagged.
- Negative regression: a diseased herd at 60 h is not flagged (72 h window), while a healthy herd at 60 h is flagged.

## F08-04 (Low) A collection missed across the year boundary is never noticed

- Exact source: `src/farmbench/engine/waste-system.ts:480-512` and the duplicate `src/farmbench/engine/automation.ts:422-425` require `waste.lastCollectionYearIndex === clock.yearIndex` and then compare bare day numbers (`collectionMissed(clock.day, lastCollectionDay + 7)`).
- Persisted before/after: with `lastCollectionDay = 360` and `lastCollectionYearIndex = 0`, the due day is 367. In year 0 `clock.day` never reaches 367, and in year 1 the year-index guard rejects the comparison, so no `COLLECTION_MISSED` notice is ever emitted though no pickup occurred.
- Ledger effect: the container-return duty is never charged for that miss.
- Exact fix: compare absolute ordinals (`lastCollectionYearIndex * 365 + lastCollectionDay + 7` vs `clock.yearIndex * 365 + clock.day`) and key the missed marker on the absolute due day.
- Positive regression: a pickup on the due day posts no notice.
- Negative regression: no pickup after day 360 emits exactly one missed notice on the due absolute day and charges the duty once.

## Resolved since prior audit

The previous run's report files in this folder were replaced without being carried forward as truth (batch rule). No prior finding is claimed resolved or still-open here; every finding above was re-derived from current source. The durable guards this audit did confirm at symbol level include `preventedPlantingPaidKey`/`preventedPlantingClaimKey` (`insurance-engine.ts:574-600`), the refused-lot once keys (`food-safety.ts#disposeRefusedLot`), and the pollution rider (`waste-system.ts#activatePollutionRider`, called by the `activate_pollution_rider` tool).
