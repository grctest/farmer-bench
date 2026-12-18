# Findings and fixes - storage, cold chain and quality cascade

Evidence classes: **source-verified** (current `src/farmbench/**`), **committed-artifact** (`lat.md/**`, catalogs), **historical** (prior `prompt_results/`). No **runtime-probed** finding: no probe was authorized.

No Critical findings. One High, five Medium, five Low.

## Resolved since prior audit

| Prior finding | Status now | Implementing symbol or current gap |
|---|---|---|
| F-05-01 - donation lot auto-selection prices without the seed the commit path uses (Low) | **Still open** | `donationOutletDecision` now accepts a seed, but `src/farmbench/engine/community.ts#resolveDonationLot` still calls it without one; the commit gate in `src/farmbench/tools/registry/community.ts` (`donate`) passes `context.seed`. |
| F-05-02 - drying erases wet-holding history (Low) | **Still open** | `src/farmbench/engine/drying.ts#clearWetClockIfDry` still sets `wetHoldingHours`/`wetHoldingLimitHours` to `undefined`; no history stamp field exists. |

No prior finding is resolved. The prior report's "no High finding" conclusion is superseded by F-05-03.

---

## F-05-03 - High - pest-contaminated lot truth is enforced only on grain haul

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate` (line 615). Sole caller: `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (line 538).
- **Caller chain**: Night infrastructure pass -> `advanceStoragePestsNight` sets `InventoryLotState.pestContaminated` at population >= 40 -> `storagePestBuyerGate` refuses only inside `applyHaulWorkOrder`. Outlets that never haul do not call it: `src/farmbench/engine/community.ts#donationOutletDecision` (line 278), `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct`, line 896), `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`sharedOutletLotBlock(..., 'insurance')`), salvage/collateral, and value-added processing of the contaminated lot.
- **Persisted before/after**: before - `lot.pestContaminated = true`, `pestExposureYearIndex/Day` set, structure `pestPopulation >= 40`. After `donate` or an insurance/salvage transfer - the lot is removed or transferred and the stamp is never priced; after `sell_direct` - the lot settles at its grade price.
- **Ledger/NAV effect**: full-value settlement/transfer for a lot the engine itself labels contaminated; NAV realises the value. No disposal duty is paid.
- **Exact fix**: move the pest truth into the shared gate - have `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` return `{code:'UNSOUND_LOT', enablingTool:'manage_storage'}` for `lot.pestContaminated === true` (with the bait action in the data), or call `storagePestBuyerGate` from every outlet including donation, direct sale, processing, insurance, salvage and collateral. Keep the haul notice for its detail.
- **Negative regression**: a pest-contaminated grain lot -> `donate` refuses `PEST_CONTAMINATED_LOT`, cash, inventory and standing unchanged; the same lot -> `sell_direct` and an insurance claim are refused.
- **Positive regression**: after `manage_storage action=bait` (4,000 c posted once, stamp cleared) the same lot donates and sells normally.

## F-05-04 - Medium - egg cold-chain warm branch has no writer

- **Evidence class**: source-verified.
- **Where**: reader `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` (lines 1039-1050) reads `stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C`. Writers of egg lots: `species-husbandry.ts` collect chore (lines 443-446) and `src/farmbench/engine/automation-effects.ts` automated collection (lines 294-297) write only `storedYearIndex/storedDay` (plus contamination).
- **Caller chain**: `labor-system.ts#createLaborSystem` -> `advanceSpeciesChoresNight` -> egg lot map. No other writer of `holdingTempC` for `productId === 'eggs'` exists in `src/farmbench/**`.
- **Persisted before/after**: `storageQuality.holdingTempC` stays undefined forever, so `warm` is always false; the 7-day `EGG_WARM_HAIRCUT_DAYS` and 14-day `EGG_WARM_SPOIL_DAYS` steps are unreachable. Only the 21-day `EGG_STALE_DAYS` step fires.
- **Ledger/NAV effect**: none directly; the egg lot is not written down as the cold-chain design intends.
- **Exact fix**: stamp the actual egg holding temperature at collection from persisted state (coop/cooler), or delete the warm branch and document stale-only grading. Do not accept a caller temperature.
- **Negative regression**: an egg lot held at a persisted 20 C -> grade B at 7 days and C at 14 days.
- **Positive regression**: an egg lot held at 5 C -> no warm step; B only at 21 days.

## F-05-05 - Medium - produce Night loss is priced from caller-declared holding conditions

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/registry/storage.ts#storageToolEntries`, `hold_produce` branch (lines 3132-3221) writes `holdingTempC: temperatureC` and `holdingRhPct: humidityPct` into `storageQuality`. Reader: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (lines 1415-1424). Contrast `holdFlowers` (lines 1758-1866), which ignores caller temperature and reads the cooler.
- **Caller chain**: agent -> `hold_produce {lotId, temperatureC, relativeHumidityPct}` -> Night agronomy `advanceStoredCropQuality` -> `produceHoldingLoss` -> loss share and grade.
- **Persisted before/after**: `holdingTempC` from the harvest overlay midpoint (for example 12 C) -> caller value (for example 4 C); `storageLossPct` grows more slowly or not at all.
- **Ledger/NAV effect**: no ledger entry; the produce lot keeps more `valueCents`, so NAV is higher than the real holding conditions justify.
- **Exact fix**: derive produce holding conditions from a linked cooler structure (the flower pattern) or clamp the caller readings to structure/weather truth; echo unbacked readings in `ignoredArgs`.
- **Negative regression**: caller declares 4 C / 95% with no cooler -> Night uses catalog/ambient truth and still prices rot/chilling.
- **Positive regression**: a lot actually held in a real cooler at 4 C -> loss is low and the reading matches the structure.

## F-05-06 - Medium - combustion-risk forage is not hard-refused when consumed as feed

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#unsafeForageConsumptionBlock` (line 1016) has its only caller in the waste Night pass (line 772). The feed path `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (lines 1426-1483) prices `wetHolding`/`damp`/`spoilage` as a health penalty. `src/farmbench/engine/forage.ts#forageLotSaleBlockReason` refuses the sale.
- **Caller chain**: `advanceForageNight` stamps `combustionRiskPct`/`unsaleable` -> feed ration consumes the hay lot -> hazard penalty only. No consumption block.
- **Persisted before/after**: `ForageLotRecord.unsaleable = true` (heating and quality < 60) or a low `foragePriceFactor`; the inventory lot's grade is unchanged; feeding consumes it.
- **Ledger/NAV effect**: the farm avoids the disposal duty and converts the bale into feed value; only herd health/mortality absorbs part of it.
- **Exact fix**: call `unsafeForageConsumptionBlock` before ration consumption and before any feed-sale/diversion outlet, returning the `LotConsumptionBlock` with its enabling tool; keep the health penalty for merely damp feed.
- **Negative regression**: a bale with `combustionRiskPct > 0` / unsafe flag fed -> refused `UNSOUND_LOT`, no consumption, no health penalty.
- **Positive regression**: a sound bale -> consumed normally.

## F-05-07 - Low - `HerdState.pickupMisses` has no writer

- **Evidence class**: source-verified.
- **Where**: field `src/farmbench/engine/state/herd-state.ts#HerdState.pickupMisses` (line 185); read at `src/farmbench/tools/registry/foundation.ts` (line 589); validated at `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` (lines 555-559); the live miss path `src/farmbench/engine/livestock.ts#updateLivestock` (lines 684-783) uses a local variable.
- **Caller chain**: Night processing settlement -> `processorPickupOutcome` missed -> local `pickupMisses += 1` -> `scheduled[].amountCents` cut, due date +3, `adjustReputation`.
- **Persisted before/after**: `herd.pickupMisses` stays undefined; the persisted consequences are the reduced scheduled amount, the new due date and the reputation score.
- **Ledger/NAV effect**: none directly from the field; the reduced amount is the economic consequence (and F-05-11 for the receivable).
- **Exact fix**: persist the cumulative miss count on the herd (and read it in the processor standing/gate), or remove the field and its readout.
- **Negative regression**: a forced miss -> `herd.pickupMisses` increments and survives the year rollover.
- **Positive regression**: an on-time pickup -> the field stays 0.

## F-05-08 - Low - honey storage days reset at the crop-year boundary

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` (line 373): `days = input.day === 1 ? 1 : Math.min(365, input.storageDays + 1)`. Caller: `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` (line 108).
- **Caller chain**: `bees.ts#createApiarySystem` Night -> settle storage -> `apiaryStorageQuality` -> grade/multiplier.
- **Persisted before/after**: `ApiaryState.storageDays` 365 on day 365 -> 1 on day 1; `lossPct` drops with `days^0.5` while moisture, temperature and humidity remain.
- **Ledger/NAV effect**: honey lots can be valued higher after the rollover than cumulative storage justifies.
- **Exact fix**: carry storage days across the year (absolute ordinal or no reset), keeping the 365 cap.
- **Negative regression**: storing through day 365 -> 1 keeps the day count (or stays monotone) and the loss does not drop.
- **Positive regression**: a fresh store starts at 0 and reaches 1 after one night.

## F-05-09 - Medium - storage/cold-chain alerts lack deadlines and some lack enabling tools

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/market-system.ts#createMarketSystem` emits `WET_HOLDING_LIMIT` with no `deadlineDay`/`enablingTool`; `src/farmbench/engine/forage.ts#forageAlerts` rows have neither; `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` emits `EGG_COLD_CHAIN`/`EGG_STALE` with no structured tool. `src/farmbench/engine/observe.ts#AlertObservation.deadlineDay` is optional and no storage/cold-chain alert sets it.
- **Caller chain**: Night writers -> `notices`/alert helpers -> observation fan-in (`src/farmbench/engine/observe-views.ts` line 5060 for forage) -> `finalizeAlert`.
- **Persisted before/after**: observation-only; no state change.
- **Ledger/NAV effect**: none; the gap is that the agent sees the failure without when/with-what.
- **Exact fix**: add `deadlineDay` (wet limit hours/24, graded shelf-life expiry, hold tick) and a structured `enablingTool` to each storage/cold-chain notice/alert; add egg and forage codes to the notice map.
- **Negative regression**: a combustion-risk bale alert carries `manage_forage` and a deadline; a wet-limit notice names remaining hours.
- **Positive regression**: a sound lot produces none of these alerts.

## F-05-10 - Medium - alternate outlets read the persisted grade but not the sale-derived effective grade

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (lines 590-625) reads `lot.grade`; `#sharedOutletLotBlock` (line 980); donation `src/farmbench/engine/community.ts#donationOutletDecision` (line 278); insurance `src/farmbench/tools/registry/insurance.ts` (line 112). Contrast `src/farmbench/engine/drying.ts#effectiveGradeForLot` used by `src/farmbench/engine/markets.ts#spotQuoteForLot` and elevator settlement.
- **Caller chain**: Night writes moisture/wet hours/DON -> `effectiveGradeForLot` returns `sample` at cash outlets -> `sharedOutletLotBlock` returns null at donation because the persisted grade is still `US No. 1`.
- **Persisted before/after**: `lot.grade` unchanged `US No. 1`; `moisturePct`/`wetHoldingHours`/`donRiskPct` high. No mutation at the outlet.
- **Ledger/NAV effect**: donation is zero cash; the parity break is food-safety and trust, and insurance/salvage/collateral may value the lot at the persisted grade.
- **Exact fix**: make the shared grade gate consult the same state-derived floor (pass grain-handling context and call `effectiveGradeForLot` for grain lots), refusing `UNSOUND_LOT` when the effective grade is `sample` or worse; disclose the effective grade in the outlet result.
- **Negative regression**: a mycotoxin-suspect grain lot -> donation refuses or discloses `sample`, not `US No. 1`.
- **Positive regression**: a sound dry lot with a low risk index -> donation accepts.

## F-05-11 - Medium - a missed processor pickup leaves an uncollectible receivable and no loss

- **Evidence class**: source-verified.
- **Where**: sale books receivables in `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`livestockSaleBookValueEntries` with `proceedsAccountId: 'receivables'`, `processorPickupFromSale` line 1439); the miss reduces `scheduled[].amountCents` in `src/farmbench/engine/livestock.ts#updateLivestock` (lines 720-745); settlement credits only the reduced amount in `src/farmbench/engine/market-system.ts#settleProcessingItems` (lines 1142-1170).
- **Caller chain**: product sale -> receivable debited at full revenue -> Night miss -> scheduled amount cut -> due settlement pays the cut amount -> residual receivable remains.
- **Persisted before/after**: `scheduled.amountCents` 100000 -> 80000 (example 20% penalty); `receivables` ledger balance unchanged until settlement, then credited 80000, leaving 20000; no `losses` entry.
- **Ledger/NAV effect**: receivables and therefore NAV stay overstated by the penalty forever; the P&L never records the loss.
- **Exact fix**: when a pickup is missed, post a balanced write-off (`losses` debit / `receivables` credit) for the penalty, or reduce the receivable and the scheduled amount in the same settled transaction; persist the penalty on the scheduled item.
- **Negative regression**: a forced miss -> after settlement `receivables` returns to its pre-sale balance and a `losses` entry equals the penalty.
- **Positive regression**: an on-time pickup -> receivables cleared exactly and cash equals revenue.

---

## Severity summary

| Severity | Ids |
|---|---|
| Critical | none |
| High | F-05-03 |
| Medium | F-05-04, F-05-05, F-05-06, F-05-09, F-05-10, F-05-11 |
| Low | F-05-01, F-05-02, F-05-07, F-05-08 |
