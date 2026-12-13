# Findings and fixes - dairy cow and milk

Severity-ranked. **Critical: 0, High: 0, Medium: 3, Low: 6.** Runtime was not re-probed; all findings are source-verified.

## Resolved since prior audit

| Prior id | Disposition | Current evidence |
|---|---|---|
| F-01 disposal compounding runs despite an opt-in contract | **Still open** | `src/farmbench/engine/finance/lifecycle-night.ts:51` still calls `advanceDisposalCompounding` unconditionally; `enableDisposalCompounding` (`livestock-husbandry.ts:54`) has no reader. |
| F-02 SCC decays without paid treatment | **Still open** | `src/farmbench/engine/livestock-tick.ts:1025` still does `scc = max(80, round(scc * (mastitis > 0 ? 1 : 0.75)))`, and `:1018-1022` still resets `mastitis = 0`, `scc = 80` at calving with no treatment. |

No prior finding is resolved by this run.

## M-01 - HPAI milk hold uses days as ticks, shortening the advertised 14-day hold to 3.5 days

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reportable.ts#dairyHpaiMilkHoldTicks:159-161` (returns `CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays`), consumed by `#applyDairyHpaiMilkHold:164-172`; calibrated value `src/farmbench/engine/calibrated-livestock.ts:480-483` (`milkHoldDays: 14`).
- **Caller chain:** dairy HPAI infection -> `advanceHerdDisease:350-357` -> `applyDairyHpaiMilkHold(herd, currentTick)` -> `milkHoldUntilTick = currentTick + 14` -> `milkHoldStatus` -> collection/sale refusal `MILK_HOLD`.
- **Persisted before/after:** before: no hold. After: `milkHoldUntilTick` 14 ticks ahead (3.5 days at four ticks/day), not 14 days (56 ticks).
- **Ledger/NAV effect:** the hold releases early, so milk from a still-affected cow can be sold; the post-calibration effect is a shorter quarantine and earlier sale.
- **Exact fix:** `return CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays * TICKS_PER_DAY;` (or rename the calibrated field to `milkHoldTicks: 56` and document the unit). Publish days in `get_dairy_status`.
- **Positive regression:** `report_disease high_path_ai` on a dairy herd -> `milkHoldStatus.remainingTicks` starts at 56 and collection is refused through day 14.
- **Negative regression:** after 56 ticks, collection resumes; a caller `milkHoldDays`/`hold` argument cannot shorten it.

## M-02 - Disposal compounding runs unconditionally while the design says it is opt-in

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `finance/lifecycle-night.ts:51`; `livestock-husbandry.ts:54,1674`.
- **Caller chain:** Night finance composer -> `disposalCompoundingNight` -> `advanceDisposalCompounding`.
- **Persisted before/after:** undisposed death -> `fines` debit, `cash`/`accounts_payable` credit, key settled, possible enteric disease.
- **Ledger/NAV effect:** cash/payable and herd value.
- **Exact fix:** guard on the persisted flag and keep the preview, or delete the dead flag and correct the doc. One shared owner across the three animal audits.
- **Positive regression:** flag unset -> no `fines` entry, preview positive.
- **Negative regression:** flag set -> one keyed charge, no repeat.

## M-03 - Multi-carcass compounding prices every death at the newest death's lateness

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `livestock-husbandry.ts#staleDisposalClock:1575-1580`; `#advanceDisposalCompounding:1683-1703`.
- **Caller chain:** finance Night -> stale clock -> charge -> all keys settled.
- **Persisted before/after:** deaths at ordinals 10 and 100 -> charge from 100, both keys marked.
- **Ledger/NAV effect:** older carcass charge understated forever.
- **Exact fix:** price each outstanding death by its own lateness and key; publish per-death preview.
- **Positive regression:** 90-day-apart deaths -> oldest lateness priced, each key once.
- **Negative regression:** single death unchanged.

## L-01 - SCC decays for free when mastitis count is zero and resets at calving

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts:1025` (decay), `:1018-1022` (calving reset).
- **Caller chain:** Night dairy branch -> `scc` -> `deriveMilkComponents`/`milkSettlementMultiplier`.
- **Persisted before/after:** SCC 400k with mastitis 0 -> 300k next night, with no treatment or cost.
- **Ledger/NAV effect:** can restore a premium grade for free.
- **Exact fix:** decay only after a completed paid course, or toward a history floor, and carry unresolved cases through calving.
- **Positive regression:** residual SCC 400k, no treatment for 5 nights -> grade does not silently return to premium.
- **Negative regression:** treated and withdrawal-lapsed herd -> SCC decays as designed.

## L-02 - No bulk-tank hygiene state

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `tank_check` in `src/farmbench/engine/care.ts#CARE_TASK_SPECS:144-151`; no tank-cleanliness field in `src/farmbench/engine/state/herd-state.ts`.
- **Caller chain:** `husbandry_task tank_check` records a care stamp only; no grade, spoilage or contamination consumer.
- **Persisted before/after:** a "dirty tank" leaves no persisted state, so the failure class cannot be triggered.
- **Ledger/NAV effect:** none.
- **Exact fix:** add a bounded tank-hygiene stamp consumed by load grade or spoilage, or explicitly document that tank hygiene is out of scope and remove it from the prompt's required failure list.
- **Positive regression:** skipped tank washes past the window -> grade haircut or spoilage uplift until a paid wash.
- **Negative regression:** washed tank -> unchanged premium.

## L-03 - Donation omits the herd withdrawal probe

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/community.ts:1461-1465`.
- **Caller chain:** `donate` -> `lotConsumptionBlock` without `withdrawalActive`.
- **Persisted before/after:** withdrawn milk/cull lot donated; standing rises.
- **Ledger/NAV effect:** no cash mint; standing neutralized in NAV.
- **Exact fix:** pass the aggregate withdrawal or lot probe.
- **Positive regression:** withdrawn lot -> residue hold refusal.
- **Negative regression:** clean lot unchanged.

## L-04 - Per-cow SCC is overwritten with the herd-level value at each collection

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock.ts:1905-1935` (stamps `scc: sccApplied` on every milked cow).
- **Caller chain:** collect -> per-cow rows -> `advanceDairyCows` next Night.
- **Persisted before/after:** individual cow SCC variation is replaced by one herd value (plus calibration uplift) after each milking.
- **Ledger/NAV effect:** none directly; weakens per-cow detail.
- **Exact fix:** keep the per-cow SCC and apply the calibration uplift only to the lot-level settlement readout.
- **Positive regression:** two cows with SCC 100 and 400 keep distinct rows after collection.
- **Negative regression:** herd-mode aggregate unchanged.

## L-05 - `herdHasTickReserves` ignores pasture intake

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves:401-449`, used at `:574-581`.
- **Caller chain:** `finalizeHerdTick` -> `otherCarePenalty` -> `adjustedHealthPct`.
- **Persisted before/after:** a pasture-fed dairy herd with an empty reserve loses care health points although sufficiency is 1.
- **Ledger/NAV effect:** extra health loss and `CARE_OVERDUE`.
- **Exact fix:** include pasture intake or gate on `feedSufficiency < 1`.
- **Positive regression:** adequate pasture, empty reserve -> no care penalty.
- **Negative regression:** no pasture, no reserve -> penalty applies.

## L-06 - Shared-water contact factor is unreachable

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `livestock-disease.ts#withinHerdContactFactor:48-64`; call `livestock-tick.ts:1108-1137`.
- **Caller chain:** tick -> `advanceHerdDisease` without `sharedWater`.
- **Persisted before/after:** prevalence grows as if troughs were shared.
- **Ledger/NAV effect:** none directly.
- **Exact fix:** pass a trough-derived flag or delete the dead parameter.
- **Positive regression:** separate troughs -> 0.75 factor.
- **Negative regression:** shared trough unchanged.
