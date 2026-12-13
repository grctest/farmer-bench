# Findings and fixes - feedlot cattle

Severity-ranked. **Critical: 0, High: 0, Medium: 3, Low: 4.** Runtime was not re-probed; all findings are source-verified.

## Resolved since prior audit

| Prior id | Disposition | Current evidence |
|---|---|---|
| F-01 disposal compounding runs despite an opt-in contract | **Still open** | `src/farmbench/engine/finance/lifecycle-night.ts:51` calls `advanceDisposalCompounding` unconditionally; `enableDisposalCompounding` (`livestock-husbandry.ts:54`) has no reader in `src`. |
| F-02 pen-cleaning due alert ignores manure load | **Still open** | `penCleaningDueDays` (`src/farmbench/engine/care.ts:348-356`) still derives only from `daysSinceBedding`; feedlot-only and null when never bedded. `remove_manure` still records the `clean` task, which shares the `lastBedding*` clock (`care.ts:561-563`). |

No prior finding is resolved by this run.

## M-01 - Pen condition, manure pathology and ammonia only decay for herds registered in the predation seam

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-husbandry.ts#penConditionGainFactor:1872-1878`, `#ammoniaPpmForHerd:1919-1940`; writer `src/farmbench/engine/predation.ts#advancePredationNight:892-921`; registration `predation.ts#registerPredation:236-266`.
- **Caller chain:** Night tick -> `advancePredationNight` (registered herds only) -> `beddingConditionPct` decay -> `penConditionGainFactor` in `advanceHerdForTick:889-892` and `ammoniaPpmForHerd` inside `herdDiscipline`.
- **Persisted before/after:** unregistered herd: `predation` undefined, pen reads clean (90). Registered herd: `beddingConditionPct` falls 1.5/night to a floor of 40, pests rise.
- **Ledger/NAV effect:** no direct posting; lower gain factor and ammonia penalties reduce weight, health and eventual carcass value.
- **Exact fix:** derive pen condition from persisted manure load and pen-cleaning age in the livestock tick (or from `herd.manureKg`/`penManureKgPerDay`), and let `remove_manure`/`pen_cleaning` restore it; keep the predation seam's hygiene as an additional path rather than the only one.
- **Positive regression:** feedlot never registered for predation, manure removed on schedule -> gain factor stays 1 and no ammonia penalty.
- **Negative regression:** same pen left un-mucked for 14 days -> gain factor below 1 and an ammonia notice, without any predation registration.

## M-02 - Disposal compounding runs unconditionally while the design says it is opt-in

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight:51`; flag `livestock-husbandry.ts:54`; `advanceDisposalCompounding:1674`.
- **Caller chain:** Night finance composer -> `disposalCompoundingNight` -> `advanceDisposalCompounding` -> `fines` posting and `disposal.avian` outbreak draw.
- **Persisted before/after:** before: undisposed death movement. After: `fines` debit, `cash`/`accounts_payable` credit, settlement key, possible disease stamp.
- **Ledger/NAV effect:** cash or payable; disease lowers value and sale eligibility.
- **Exact fix:** either guard on the persisted flag and keep the preview otherwise, or delete the dead flag and correct `lat.md/livestock-systems.md`. One owner should apply it once across the three animal audits.
- **Positive regression:** flag unset -> no `fines` entry, preview still positive.
- **Negative regression:** flag set -> exactly one keyed charge; Night re-run adds none.

## M-03 - Multi-carcass compounding prices every death at the newest death's lateness

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock:1575-1580`; `#advanceDisposalCompounding:1683-1703`.
- **Caller chain:** finance Night -> stale clock -> charge -> all outstanding keys settled.
- **Persisted before/after:** two deaths at ordinals 10 and 100 -> one charge priced from 100, both keys marked.
- **Ledger/NAV effect:** understates the older carcass's geometric charge permanently.
- **Exact fix:** price each outstanding death by its own lateness and key, or at minimum price the set from the oldest death; publish per-death preview.
- **Positive regression:** 90-day-apart deaths -> charge reflects the older one, each key once.
- **Negative regression:** single death -> unchanged.

## L-01 - `processing` grade is not treated as an unsound lot

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES:486-495`; grade emitters `livestock-processing.ts:891-927,357-379,402-424`; discount `grade-discounts.ts:73`.
- **Caller chain:** processing outlet writes `lot.grade = 'processing'` -> later product sale -> `lotGradeHoldQuarantineBlock` does not refuse -> `gradeMultiplier('processing')` = 0.95.
- **Persisted before/after:** lot with `grade: 'processing'` remains saleable at 95% of base instead of being refused or disposed.
- **Ledger/NAV effect:** can mint cash from a condemned carcass.
- **Exact fix:** add `processing` to `UNSOUND_LOT_GRADES` (or map it to a zero-value disposal at `lotDisposalCostCents`), keeping `A/B/C` unaffected.
- **Positive regression:** `processing` lot -> `UNSOUND_LOT` refusal; disposal posts the published cost.
- **Negative regression:** `A`/`B`/`C` lot -> unchanged pricing.

## L-02 - Shared-water contact factor is unreachable

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `livestock-disease.ts#withinHerdContactFactor:48-64`; call `livestock-tick.ts:1108-1137`.
- **Caller chain:** tick -> `advanceHerdDisease` without `sharedWater`.
- **Persisted before/after:** prevalence grows as if water were shared (`water = 1`).
- **Ledger/NAV effect:** none directly.
- **Exact fix:** pass a trough-layout-derived flag or delete the dead parameter.
- **Positive regression:** separate troughs -> 0.75 factor.
- **Negative regression:** shared trough -> unchanged.

## L-03 - Per-head hunger/thirst tiers are never published

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `livestock-reserves.ts#herdDetailNutritionStatus:840`, `#nutritionShareAlerts:867`.
- **Caller chain:** none in `src`.
- **Persisted before/after:** no state change; observation omits `worstHunger`/`worstThirst`/affected ids.
- **Ledger/NAV effect:** none directly; weakens early warning.
- **Exact fix:** surface from herd observation and merge the alerts.
- **Positive regression:** starving pen -> high severity alert with ids.
- **Negative regression:** fed pen -> no alert.

## L-04 - Donation omits the herd withdrawal probe

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/community.ts:1461-1465`.
- **Caller chain:** `donate` -> `lotConsumptionBlock` without `withdrawalActive`.
- **Persisted before/after:** a withdrawn lot may be donated; inventory falls, standing rises.
- **Ledger/NAV effect:** no cash mint; donated standing is neutralized in NAV.
- **Exact fix:** pass the aggregate withdrawal (or lot probe) as `withdrawalActive`.
- **Positive regression:** withdrawn lot -> residue hold refusal.
- **Negative regression:** clean lot -> unchanged.
