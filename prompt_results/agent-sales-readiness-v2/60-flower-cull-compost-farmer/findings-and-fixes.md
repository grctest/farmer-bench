# Findings and fixes - flower cull / compost

Severity: **Critical / High / Medium / Low**. Each row carries its defect class where one applies: `advisory-only helper`, `notice-only tool`, `silent default`, `caller-supplied price`, plus `dead channel` / `harness fault` / `mint risk` where those fit better.

Evidence convention: a finding is complete only when it names a `file#symbol` pair with its live-caller chain, or quotes a fixed-seed dispatcher probe. All probes are `--seed 1` unless stated; seeds are `createRun({ seed })` values, and the probe scripts live in `probes/` beside this file.

**No live mint was observed.** The cull boundary fails closed: every cull probe paid zero or a negative disposal. The high-severity findings are about a dead outlet, a missing disposal economy and harness-fault classification.

---

## High

### F60-1 - The cull-accepting channel cannot sell its only accepted grade [dead channel]
- `src/farmbench/catalog/data/markets/markets.json` `channels[5]` (`flower_cull`) accepts only `cull` at -60%, 900 bunches/day.
- Chain: `src/farmbench/tools/registry/market-channels.ts#sell_direct` -> `src/farmbench/engine/direct-channels.ts#channelAcceptsGrade` / `#isCullChannel` (cull accepted) -> `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` -> `#lotGradeHoldQuarantineBlock` -> `#UNSOUND_LOT_GRADES` (contains `cull`) -> `UNSOUND_LOT`.
- Probe (seed 1 and seed 2): `sell_direct{channel:'flower_cull', crop:'cut_flowers', quantity:50, lotId:<cull>}` -> `HARNESS_ERROR`, cash `0`, inventory unchanged. Without a cooler it fails earlier on `COOLING_REQUIRED`.
- Fix: choose one owner. Either delete the `flower_cull` channel and make paid disposal the only cull exit (consistent with this lens), or give it a dedicated disposal settlement that skips the human-consumption soundness check while keeping hold/quarantine/traceability. Do not leave the catalog and the shared gate disagreeing.

### F60-2 - Legitimate refusals surface as HARNESS_ERROR [harness fault]
- `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` does not contain `UNSOUND_LOT`, `QUALITY_REFUSED`, `COOLING_REQUIRED` or `NON_BUSHEL_LOT`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` (line 1575) rejects any code failing `#isKnownToolCode`.
- Observed on live handlers: `sell_direct` (`UNSOUND_LOT`, `COOLING_REQUIRED`), `settle_florist_demand` (`QUALITY_REFUSED`), `sell_spot` (`NON_BUSHEL_LOT`). All four returned `HARNESS_ERROR` with `harness: true` and no state change.
- This is the opposite of the documented contract in `lat.md/error-model.md#Harness faults`: a harness fault must mean a real programming fault, never a domain refusal.
- Fix: register the four codes (or map them to registered families such as `LOT_REFUSED`/`PRECONDITION_FAILED`) in `tool-codes.ts#TOOL_RESULT_CODES`, add them to each tool's declared result codes, and keep `HARNESS_ERROR` for genuine exceptions.

### F60-3 - No flower-cull waste duty and the standing hit is notice-only [dead/missing + notice-only tool]
- `src/farmbench/engine/waste-system.ts#WasteDutyKind` / `#WASTE_DUTY_KINDS` have eleven duties, none ornamental; `DUTY_COST_CENTS` has no flower band; `#advanceWasteNightTick` samples only that list and only when an uncontained spill or overdue dead stock exists.
- `#wasteStandingHit` is computed in `#wasteInspectionOutcome` and printed in a notice; no standing authority is written with it.
- Probe: one Night with a cull lot has the same cash delta as one without (`-140,593` both); the only difference is a `FLOWER_EXPIRED` notice.
- Fix: add a `flower_cull` duty kind, cost band and regulation row; detect unmanaged/expired cull flower lots in the Night sweep and charge through `#chargeWasteDuty` with a once key; apply `#wasteStandingHit` to the neighbour/regulator standing record.

### F60-4 - Compost consumes only herd manure; flower cull is not a feedstock [dead/missing]
- `src/farmbench/engine/manure-storage.ts#buildCompostPile(state, facilityId, feedstockKg, clock)` draws `removeManureFromPool` + `drawManureFromStorage` and sets `feedstockSpeciesId = dominantManureSpecies(state)`; no inventory lot input exists.
- Caller: `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` `manage_manure action=pile` (facilityId, feedstockKg only).
- Probe: `pile{facilityId, feedstockKg:10, lotId:<cull>, feedstockSpeciesId:'cut_flowers'}` -> `VALIDATION_ERROR` (additional properties), cull lot `100 -> 100`; a clean 1 kg pile creates `COMPOST-0-2-0` from manure.
- Fix: accept an optional `feedstockLotId`, convert bunches with `flower-contract.ts#flowerBunchesToPounds`, debit with `storage-logistics.ts#consumeInventoryQuantity`, and keep `COMPOST_FINISHED_SHARE` (`0.55`) as the mass bound. Add an ornamental nutrient profile so `applyFinishedCompost` does not return `UNSUPPORTED`.

---

## Medium

### F60-5 - The shared price authority still pays 35% for a positive cull quote [mint risk, latent]
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` -> `#qualityAdjustedPriceCents` with `grade-discounts.ts#GRADE_DISCOUNTS['cull'] = 0.65` pays `227` on a `650` quote, and `#gradeMultiplier('cull')` is `0.35`. Only the `UNSOUND` gate keeps this away from cash, and `flower_cull` is a caller that would reach it.
- Probe helper rows: `cull@650 -> 227`; `cull@0+booked -> 0` (`UNSELLABLE_CROP`); `florist_a@650 -> 650`; unknown `florist_d@650 -> 618` (5% default).
- Fix: in `settledLotPriceCents`, add a flower-aware guard that refuses cull with a named code unless the caller is the registered disposal outlet; do not rely on one downstream tool gate.

### F60-6 - Forced/refused disposal destroys the whole lot and returns OK [silent default]
- `src/farmbench/tools/registry/market-channels.ts#disposeRefusedLotForForcedSale`, `src/farmbench/tools/registry/community.ts#disposeRefusedLotForDonation`, `src/farmbench/tools/registry/value-added-processing.ts#disposeRefusedLotForProcessing` all call `flower-enterprise.ts#disposeFlowerLot` with the whole floored lot quantity and return `code: 'OK'`.
- Probe: a 50-bunch sale request on a 100-bunch cull lot disposed `100` bunches and charged `2,500c`; a 50-bunch donation did the same.
- Fix: dispose the requested quantity (whole lot only when omitted), and return a distinct refusal code carrying the disposal payload.

### F60-7 - Two forked florist settlement paths [duplicate authority]
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` uses the `florist_direct` catalog channel, requires a serviceable cooler, charges 2 labour minutes/bunch and moves buyer standing.
- `src/farmbench/tools/registry/diversification.ts#settle_florist_demand` -> `flower-enterprise.ts#settleFloristDemand` uses `markets.ts#marketPriceForLot` directly, has no cooler gate, no labour, a seeded annual demand cap and culls the remainder.
- Probe: 50 florist_a bunches via `sell_direct` grossed `32,500` minus `3,000` labour; 100 florist_a bunches via `settle_florist_demand` paid `65,000` with no labour and no cooler.
- Fix: one settlement authority for the florist buyer. If the demand cap is real, apply it inside `sell_direct`; otherwise retire `settle_florist_demand`.

### F60-8 - The direct-channel premium is swallowed by the book-value cap [silent default]
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` passes both `valueCents` and the channel price into `market-sale-paths.ts#settledLotPriceCents`, which pays `min(settledValue, gradeAdjustedMarket)`.
- Flower harvest books `valueCentsPerUnit = base x quality.valueFactor x bookedHoursFactor` (`crop-completion.ts#applyFlowerHarvestCompletion`), so for `florist_a` the book value equals the 650c reference. `direct-channels.ts#directSalePriceCents(650, 18, standing 50)` is `709`, but the payable is `650`. The 18% florist premium never reaches cash.
- Fix: pass `bookValueIsCostBasisOnly: true` for ornamental bunches, or price the payable from `gradeAdjustedMarketPriceCents`.

### F60-9 - Partial demand settlement silently culls the remainder [notice-only outcome]
- `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` relabels every unsold bunch of a partially taken lot to `cull` (lines 579-613) without a disposal posting or an explicit warning.
- Probe: 400-bunch lot, request 100 -> `soldBunches: 100`, `culledBunches: 300`, cash `+65,000`; the 300 cull bunches can afterwards only exit through 25c/bunch disposal.
- Fix: keep the remainder saleable, or post the disposal cost and return it in `data.cullDisposalCostCents`.

### F60-10 - The waste standing hit is never applied [notice-only tool]
- `src/farmbench/engine/waste-system.ts#wasteStandingHit` has no consumer outside `#wasteInspectionOutcome` (notice text) and `automation.ts` (status text).
- Fix: write the hit to the neighbour/regulator standing authority at the Night inspection site, or delete the helper and the "standing" claim in the notice.

### F60-11 - Flower grade reader takes the best label, not the worst grade [silent default]
- `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` returns the stamped `lot.grade` first and only falls back to `storageQuality.flowerQuality.grade`; `grade-discounts.ts#worstGrade` is not used.
- Probe: `lot.grade='florist_a'`, snapshot `cull` -> sold 50 bunches at 650c (`cash +29,500`) and donated for `+8` standing. No current writer diverges the two (`crop-quality.ts#advanceStoredCropQuality` writes both), so this is latent.
- Fix: resolve `worstGrade([stamped, snapshot])` floored to `cull`, and add an invariant that the two agree.

### F60-12 - `collect_waste` silently ignores a named duty [silent default]
- `src/farmbench/tools/registry/operations.ts#collect_waste` reads only `collected` and always charges `container_return`.
- Probe: `collect_waste{collected:true, duty:'flower_cull'}` -> `OK`, cash `-4,000`, `dutyCostCents: 4000`.
- Fix: validate an optional `duty` against `WASTE_DUTY_KINDS`, or reject unknown keys.

---

## Low

### F60-13 - `gradeMultiplier(undefined)` is neutral 1 [silent default]
- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` returns `1` for a missing grade; only the flower outlets' `persistedFlowerSaleGrade` cull floor mitigates it.
- Fix: make the missing-grade default depend on the lot class (cull for ornamental) or require an explicit grade.

### F60-14 - Published helpers with no live callers [advisory-only helper]
- `src/farmbench/engine/flower-enterprise.ts#flowerDemandRolloverSnapshot` - zero production callers (the docs describe a rollover caller that does not exist).
- `src/farmbench/engine/flower-quality.ts#flowerLotGrade` - zero callers.
- `src/farmbench/engine/waste-system.ts#expiredProductApplied` - zero callers outside the public barrels.
- Fix: wire each into its documented consumer or delete it.

### F60-15 - `hold_flowers` rejects keys its handler promises to echo [schema/handler drift]
- `src/farmbench/tools/registry/storage.ts#holdFlowers` builds `ignoredArgs` for `holdingTempC`, `holdingRhPct`, `grade`, `priceCents`, but the dispatcher schema rejects them first: `manage_storage{action:'hold_flowers', lotId, holdingTempC:-40, priceCents:123}` -> `VALIDATION_ERROR` "must NOT have additional properties", `ignoredArgs:['priceCents']`.
- The unadorned call works (`OK`, stamps `storageStructureId: 'flower_cooler'`).
- Fix: align the tool schema with the handler's accepted keys, or drop the dead `ignoredArgs` list.

### F60-16 - Storage slice points held flower lots at processing [misleading hint]
- `src/farmbench/engine/observe-views-slices.ts` flower row sets `enablingTool: 'process_value_added_batch'` whenever quality exists.
- Fix: derive from grade - `sell_direct` for sound, disposal for cull - and keep `hold_flowers` for unheld lots.

### F60-17 - Channel readout advertises the dead cull outlet [misleading read]
- `get_market_channels` publishes `flower_cull` with `gateSatisfied: true`, `remainingCapacity: 900`, `enablingTool: 'sell_direct'`.
- Fix: mark channels whose accepted grades are all in `UNSOUND_LOT_GRADES` as unsatisfied, with the refusing authority named.

### F60-18 - Forged caller inputs are soft-ignored, not rejected [caller-supplied price]
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` echoes `priceCents`/`price`/`grade` in `ignoredArgs` and settles at the engine quote. Probe: forged and honest runs are identical on cash, receivables, NAV, standing and inventory - the anti-mint invariant holds - but the call returns `OK`, not a named rejection.
- Fix: if a caller supplies a price/grade alias, return a named `IGNORED_ARGUMENT` (or `VALIDATION_ERROR`) with the alias list rather than `OK`, so the agent gets an explicit refusal while the engine quote still governs.

---

## Passing checks (no finding)

- **Zero quote is never lifted.** `settledLotPriceCents` returns `0` with `UNSELLABLE_CROP` on a cull lot carrying 65,000c booked value and a zero quote (`market-sale-paths.ts` lines 605-623).
- **Caller price/grade aliases are ignored.** Honest and forged `sell_direct` runs are identical on cash (`-375,350`), receivables (`0`), NAV (`+491,166`), buyer standing (`{florist_direct: 52}`) and inventory (`100 -> 50`); `ignoredArgs` names the rejected keys. `settle_florist_demand` likewise echoes `priceCents`.
- **No standing from an unsound donation.** `donate` on a cull lot disposed the lot at `-2,500` and left `donationStandingPoints` empty; a sound florist_c gift earned `+8`.
- **Compost mass is bounded.** `COMPOST_FINISHED_SHARE` 0.55 fixes `finishedKg`, `lostKg` is the remainder, and `applyFinishedCompost` consumes `finishedKg` as its nutrient basis after 3 turns and 60 cure days.
- **Grade is stamped by the harvest path and re-checked at completion.** `crop-completion.ts#applyFlowerHarvestCompletion` re-runs `flowerStandHarvestReady` and stamps `quality.grade`; Night decay writes both the lot label and the snapshot.
- **Direction is seed-stable.** Seed 2 repeats: sound sale `cash +29,500`; `flower_cull` sale `UNSOUND_LOT`; cull-only demand `QUALITY_REFUSED`.
