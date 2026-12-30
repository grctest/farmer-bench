# Gate 3 — Progressive and bounded

Evidence class: **source-verified** (source-derived; no runtime probe run).

## Verdict

**Partial.** Decay, dead-stock compounding and capped spill accrual are bounded and integer-cents; the notice-to-comply progression is unreachable and the spill liability is double-charged by two Night hooks.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / action | `record_spill` (community/operations); `manage_predation action=dispose`; `advance_one_day` / `end_day` advance the maintaining clocks |
| Engine mutation | `advanceDisposalCompounding` (disposal compounding), `advancePredationNight` (uncollected carcass factor), `advanceWasteNightTick` (spill accrual, collection miss, inspection), `advanceWasteInspectionNight` (automation spill liability) |
| Scheduler / Night caller | `finance/lifecycle-night.ts#disposalCompoundingNight`; `finance/lending-night.ts`; `scheduler/index.ts` → `runNightAutomations` |
| Persisted state | `extendedSystems.waste.spills[].containedAt`; `programsState.funds[wasteLiabilityPostedKey]`; `programsState.applications` markers; `extendedSystems.disposalCompoundedMovementIds`; `herd.disease`; `herd.care.recentTasks` |
| Observation / alert | `SPILL_PENALTY` notice names `accrual`, `postCents`, threshold, `WASTE_NIGHT_LIABILITY_CAP_CENTS`; `DISPOSAL_COMPOUND` notice names days late; `WASTE_INSPECTION` notice names missed count and liability |
| Recovery action | `contain_spill` clears the accrual (sets `containedAt`); `manage_predation action=dispose` stops the disposal-compounding clock |
| Buyer / disposal gate | n/a (progressive-cost gate) |
| Ledger / NAV settlement | `fines` debited, `cash` credited (payOrAccrue splits cash/payable for livestock compounding); integer-cent arithmetic |
| Exact symbol | `waste-system.ts#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS`, `#noticeToComplyPassed`, `#noticeFineCents`, `#deadStockDeadlineHours`, `#deadStockConditionSeverity`; `livestock-husbandry.ts#disposalCompoundCharge`, `#DISPOSAL_COMPOUND_CAP_CENTS`; `predation.ts#advancePredationNight` |

## Bounded and integer-cents behaviour

- Spill liability is computed as `spillSize × WASTE_SPILL_BASE_PENALTY_CENTS` (500c) and posted in whole cents; `wasteNightLiabilityAccrualCents` floors at zero and caps at `WASTE_NIGHT_LIABILITY_CAP_CENTS` (50,000c) per tick, netting any active pollution rider `capCents` and the already-posted amount from `wasteLiabilityPostedKey`.
- Disposal compounding grows by `1.5 ** daysLate` from 1,500c, capped at `DISPOSAL_COMPOUND_CAP_CENTS` (30,000c); outbreak probability is capped at 0.25.
- `deadStockDeadlineHours` interpolates `DEAD_STOCK_DEADLINE_MIN_HOURS` (24) → `_MAX_HOURS` (72) from `deadStockConditionSeverity`.

## Gaps / defects

1. **Notice-to-comply cannot advance.** No producer emits `NOTICE_TO_COMPLY`, so `noticeFineCents` is unreachable. The 14-day progression is documentation only.
2. **Spill liability double-posts.** On the same Night:
   - `scheduler` → `runNightAutomations` → `advanceWasteInspectionNight` computes `wasteInspectionOutcome(...spillSize)` (full `pollutionLiabilityCents`, no rider, no per-tick cap) and calls `payOrAccrue(..., 'fines', fineCents)` with **no once-key**;
   - `finance` → `advanceWasteNightTick` computes the capped, rider-netted, once-keyed accrual for the same spill.
   The first path also repeats on a Night re-run because it has no idempotency stamp, whereas the second is idempotent.
3. **Waste inspection hardcodes severity 0.5.** `advanceWasteNightTick`'s dead-stock inspection uses `deadStockDeadlineHours(0.5)`, not the per-herd `deadStockConditionSeverity` used by `deadStockDisposalGate`. A healthy animal can be charged at the wrong deadline.
4. **Inspection standing hit is computed, not applied.** `wasteInspectionOutcome.standingHit` appears only in the notice message; no neighbour or reputation state is updated for the miss.

## Gate outcome

**Partial** — bounded and integer-cent where live; defect on the spill double-charge; unreachable notice-to-comply progression; standing hit not stateful.

