# Findings and fixes - sunflower

Evidence classes: **source-verified** (current source read), **committed-artifact**
(catalog/lat.md), **historical** (prior report only). No runtime-probed evidence exists:
the simulator, dispatcher, tests, linters and providers were not run.

## Resolved since prior audit

The prior `prompt_results/consequences/crops/sunflower/findings-and-fixes.md` is
historical. Reconciliation against current source:

| Prior id | Prior claim | Current status | Implementing symbol / evidence |
|---|---|---|---|
| U1 | Catalog water peak `seed fill` but Ky sensitive stage `flowering` | **Still open** | `yield.ts#WATER_STRESS_KY` still `sunflower: { overall: 0.85, flowering: 1.15 }`; `waterStressStageFor` still maps only `flowering`; `sunflower.json` still declares `water_sensitivity_peak: "seed fill"`. |
| U2 | Pound lots flow through bushel-named settlement parameters | **Still open** | `elevator.ts#buildSettlementTicket` still takes `quantityBu`/`priceCentsPerBu`; `#settlementTicketForLot` forwards the lot quantity unchanged. Product is correct for pound lots because callers pass pounds and cents/lb; the naming hazard remains. |
| U3 | Duplicate pollination entry points (advisory vs live sensitivity) | **Still open (documented)** | `bees.ts#pollinationSensitivityForEffect` remains advisory; `#pollinationSensitivity` remains the live path used by `#pollinationFactor`. |
| NEW-01 | Default zoned harvest bypassed sunflower settlement | **Resolved (source-verified; not runtime-tested)** | `crop-zone-commit.ts` now mirrors the whole-field harvest settlement fields (its own Sync note at line 269 says it mirrors `applyHarvestCompletion`), imports `oilseedLbPerBushel` and converts oilseed quantities, and `crop-zones.ts#harvestZone` settles per-zone stand, moisture, grade and nutrient export. Residual: no runtime parity test was run in this audit; the committed test `tests/unit/engine/enh-zoned-harvest-settlement.test.ts` is cited in the prior implementation-progress block but was not executed. |

## Findings (severity-ranked)

### F1 - High - `sell_spot scheduleHaul` books a pound oilseed lot's pounds as bushels

- **Evidence class:** source-verified.
- **Symbols:** `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  (scheduleHaul branch, `scheduleHaulBooking(state, {...}, preflightLot.id, quantity, deliveryDest, ...)`);
  `tools/registry/logistics.ts#scheduleHaulBooking` (writes `booking.unit = 'bu'`,
  `quantity: bushels`, `effectData {kind:'haul_grain', bushels}`);
  `engine/crop-haul.ts#applyHaulWorkOrder` (`haulHandlingFeeCents(hauledBushels)` at
  15c/bu) and `#haulHandlingFeeCents`.
- **Caller chain:** agent -> `sell_spot` on an undelivered `sunflower` lot with
  `scheduleHaul: true` (or a `truckId`) -> `scheduleHaulBooking` -> `haul_grain`
  work order -> scheduler completion -> `applyHaulWorkOrder` -> storage fee +
  received elevator lot.
- **Persisted before/after:** before, lot `L-x` `unit: 'lb'`, `quantity: 2200`.
  After, a `delivery` scheduled item with `quantity: 2200, unit: 'bu'`, a haul
  order for 2,200 "bushels", and a handling fee of `round(2200 x 15) = 33,000c`
  instead of `round((2200/30) x 15) = 1,100c`.
- **Ledger/NAV effect:** 31,900c excess cash debit (storage expense) on the
  example lot, plus 2,200 bu of elevator capacity consumed instead of 73.3 bu;
  the received lot keeps `unit: 'lb'`, so the booking and the lot disagree.
- **Why it matters:** a valid agent action on a pound crop silently overcharges
  by the 30 lb/bu test weight. `haul_load` deliberately refuses pound lots, so
  `sell_spot` is the only path that can reach it, and it bypasses that guard.
- **Exact fix:** in `sellSpotToolEntries`, before calling `scheduleHaulBooking`,
  convert `quantity` to bushel-equivalent for pound oilseed
  (`const bookingQty = oilseedLbPerBu === undefined ? quantity : quantity / oilseedLbPerBu`)
  and pass that; or refuse `scheduleHaul` for non-bu lots with a redirect to
  direct channels, matching `haul_load`. Prefer a single helper
  `haulQuantityInBookingUnit(lot)` shared by both.
- **Positive regression:** `sell_spot { crop:'sunflower', lotId, quantity:2200, scheduleHaul:true }`
  -> the delivery booking and haul order carry 73.33 bu, the handling fee is
  1,100c, and the received lot is 2,200 lb at the elevator.
- **Negative regression:** `sell_spot { crop:'corn', lotId, quantity:1000, scheduleHaul:true }`
  -> booking stays 1,000 bu and the fee is 15,000c (no conversion for bushel lots).

### F2 - High - Failed identity-preserved sunflower lot settles at zero payable

- **Evidence class:** source-verified.
- **Symbols:** `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`
  (`settle_specialty_contract`, `identityPreservedSettlementCents({quantityBu: quantity, commodityPriceCentsPerBu: price, ipPremiumCentsPerBu, passedSpec})`);
  `engine/specialty-contracts.ts#identityPreservedSettlementCents`,
  `#failedLotPriceCents`, `#FAILED_LOT_DISCOUNT_CENTS_PER_BU` (40).
- **Caller chain:** agent -> `settle_specialty_contract` on a sunflower pound lot
  with no persisted identity/contract -> `passedSpec` false ->
  `failedLotPriceCents(25)` = `max(0, 25 - 40)` = 0 -> `round(2200 x 0)` = 0.
- **Persisted before/after:** before, lot `L-x` valueCents ~55,000c; after, the
  lot is consumed and 0c cash/crop-sales is posted.
- **Ledger/NAV effect:** inventory falls by 55,000c and cash rises by 0: NAV loses
  the whole lot.
- **Why it matters:** the 40-cent discount is a per-bushel constant applied to a
  per-pound price; at 25c/lb it always exceeds the price. The same lot at the
  elevator would fetch about 25c/lb; the specialty path destroys it.
- **Exact fix:** convert the discount to the lot's unit before calling the
  helper: pass `failedLotDiscountCentsPerBu = 40 / (oilseedLbPerBu ?? 1)` from the
  settle handler (or make `identityPreservedSettlementCents` take a
  `unitLbPerBushel` and normalize internally). Also normalize
  `clampSpecialtyDiscountCents`'s cap in `contractSettlementCents` for pound lots.
- **Positive regression:** same failed sunflower lot settles
  `round(2200 x (25 - 40/30)) = 52,067c` (commodity less $6.17/bu-equivalent),
  and a conforming lot still pays the 120c/bu premium as 4c/lb.
- **Negative regression:** a failed canola lot (unit bu) still settles
  `round(qtyBu x (price - 40))` unchanged.

### F3 - Medium - A signed specialty contract does not satisfy the harvest buyer-contract check

- **Evidence class:** source-verified.
- **Symbols:** `engine/crop-completion.ts#hasOpenContractForCrop` (reads only
  `state.market.contracts`); `tools/registry/markets-specialty.ts#sign_specialty_contract`
  (writes `signedContractsFor(state).contracts`); `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`
  (sunflower), `#contractSettlementMode`.
- **Caller chain:** sign `sunflower_oil` -> plant/harvest -> `applyHarvestCompletion`
  -> `hasOpenContractForCrop(state,'sunflower')` false -> `contractFactor = 0.8`.
- **Persisted before/after:** the lot is minted with `valueCentsPerUnit` at 0.8x
  the priced base even though an IP buyer contract is signed.
- **Ledger/NAV effect:** about 20% of the lot's value is lost at harvest; the
  specialty premium later is computed on the discounted quote.
- **Exact fix:** include signed specialty contracts for the crop in
  `hasOpenContractForCrop` (or pass an explicit `hasCommittedBuyer` boolean from
  the harvest caller that ORs `market.contracts` with `signedContractsFor`).
- **Positive regression:** sign `sunflower_oil`, harvest, assert
  `contractSettlementMode: 'contract'` and `contractFactor: 1`.
- **Negative regression:** no contract at all still yields 0.8 and the report
  records `spot_fallback`.

### F4 - Medium - Stored sunflower consumes 30x its bushel capacity in the harvest `BIN_FULL` check

- **Evidence class:** source-verified.
- **Symbols:** `engine/crop-completion-harvest.ts#applyHarvestCompletion`
  (`availableBinBushels` from `storageCapacityAvailable(storedQuantityInStructure(...), structure.capacity)`);
  `engine/storage-logistics.ts#storedQuantityInStructure` (sums raw quantities
  across units); contrast `tools/registry/storage.ts` `store_grain` (converts
  oilseed pounds with `oilseedLbPerBushel`).
- **Caller chain:** `store_grain` a sunflower lot into bin `S-x` -> later harvest
  another grain into the same bin -> `BIN_FULL` despite free capacity.
- **Persisted before/after:** bin holds 2,200 lb sunflower (73.3 bu-equivalent);
  the check counts 2,200 against capacity.
- **Ledger/NAV effect:** none directly, but harvest is refused/rescheduled and
  the stand can pass its window while waiting.
- **Exact fix:** make `storedQuantityInStructure` unit-aware (convert
  `isOilseedWeightLot` pounds via `oilseedLbPerBushel`) or add
  `storedBushelEquivalentInStructure` and use it in the harvest pre-check.
- **Positive regression:** a 10,000 bu bin holding 2,200 lb sunflower reports
  73.3 bu used and a 9,000 bu harvest fits.
- **Negative regression:** bushel lots still sum raw bushels.

### F5 - Medium - On-farm dryer refuses pound oilseed lots

- **Evidence class:** source-verified.
- **Symbols:** `tools/registry/storage.ts#dryBatch` (`if (lot.unit !== 'bu') return NON_GRAIN_LOT`);
  contrast `engine/drying.ts#planDryerBatch`, `#dryerBatchFuelGallons` (unit-aware
  bushel math), `store_grain` and the elevator drying path (convert oilseed).
- **Caller chain:** harvest a wet sunflower lot -> `manage_storage {action:'dry_batch'}`
  -> refused.
- **Persisted before/after:** no state change; the wet lot keeps its moisture
  and wet clock.
- **Ledger/NAV effect:** no drying cost is possible; Night shrink and heating
  continue to debits.
- **Exact fix:** convert pound oilseed to `quantityBu` at the dryer boundary with
  `oilseedLbPerBushel`, run the batch, and convert the dried quantity back to
  pounds (as `grainNightShrinkLoss` already does).
- **Positive regression:** a 20% moisture sunflower lot can be dried to 10% with
  fuel debited once and pound quantity preserved by dry-matter conservation.
- **Negative regression:** a flower bunch lot stays refused.

### F6 - Medium - An unharvested sunflower field leaves no successor carryover penalty

- **Evidence class:** source-verified.
- **Symbols:** `engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`
  (`pumpkin`, `dry_bean` only), `#unharvestedCarryoverFitnessFactor`,
  `#hasUnharvestedHistoryMarker`, `#withPlantingHistoryQuality` (no caller);
  `engine/crop-completion.ts#applyPlantCompletion` (does not write history) versus
  `#withFieldHistoryOncePerCropYear` at harvest; `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`
  (sunflower and dry bean share `sclerotinia`).
- **Caller chain:** leave a mature sunflower stand unharvested -> year rolls ->
  plant sunflower/dry bean -> no history row, and no marker for sunflower -> fitness
  factor exactly 1.
- **Persisted before/after:** no yield-less planting row exists at all; even where
  one exists (harvest rows always carry a yield), sunflower is not in the marker table.
- **Ledger/NAV effect:** a successor escapes a 6% fitness haircut that a dry-bean
  predecessor with the same Sclerotinia residue is meant to trigger.
- **Exact fix:** (1) call `withPlantingHistoryQuality` from `applyPlantCompletion`
  once per crop-year so an abandoned stand leaves a documented yield-less row (shared
  with the prior pumpkin NEW-01), and (2) add `sunflower: 'unharvested_sunflower'`
  (consider `sunflower_flowers`/`cut_flowers`) to `UNHARVESTED_HISTORY_MARKERS`.
- **Positive regression:** plant sunflower, never harvest, cross the year boundary,
  then plant dry bean -> fitness 0.94 and the unharvested alert names sunflower.
- **Negative regression:** a fully harvested sunflower -> exactly 1.

### F7 - Medium - No crop-bound fungicide-window alert for sunflower despite harvest using the dry-bean window

- **Evidence class:** source-verified.
- **Symbols:** `engine/pests.ts#CROP_SPRAY_WINDOWS` (dry_bean, barley, potato only),
  `#cropSprayWindowAlert`; `engine/crop-completion-harvest.ts#applyHarvestCompletion`
  (sunflower uses `CROP_SPRAY_WINDOWS.dry_bean`); `engine/observe-alerts.ts`
  head-rot block (`sprayWindowPressure` is generic infectionPressure for sunflower).
- **Caller chain:** wet flowering sunflower -> observation -> no window alert;
  harvest -> protectant window graded.
- **Persisted before/after:** none (observability gap).
- **Ledger/NAV effect:** the agent can miss a recoverable protectant window and
  take a sample grade.
- **Exact fix:** add a `sunflower` row to `CROP_SPRAY_WINDOWS` reusing the
  `dry_bean_sclerotinia` profile and the same 7/10-day offsets, and feed
  `sclerotiniaDiseasePressure` into the alert pressure for sunflower.
- **Positive regression:** at flowering with pressure 0.4 the alert fires with a
  deadline day and `spray_field`.
- **Negative regression:** dry heads with pressure 0 produce no window alert.

### F8 - Medium - Oilseed storage risk uses grain-generic moisture, not the 8-10% catalog safe band

- **Evidence class:** source-verified.
- **Symbols:** `engine/drying.ts#mycotoxinRiskIndex` (`wetness = max(0, moisture - 14)`),
  `#mycotoxinCoefficientForProfile`; `engine/storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS`
  (15% / 15 C / 12 h); committed artifact
  `catalog/data/grain-handling.json` sunflower `safe_storage_moisture_pct 8-10`.
- **Caller chain:** store a 12% sunflower lot warm -> Night shrink and grade aging
  run, but no heating and no mycotoxin risk.
- **Persisted before/after:** lot at 12% is above its catalog safe band yet
  `mycotoxinRiskIndex` = 0 and `siloHeatingRisk` false.
- **Ledger/NAV effect:** under-prices mould/heat loss for a storage-sensitive oilseed.
- **Exact fix:** derive the wetness baseline from the profile's
  `safe_storage_moisture_pct.max` (e.g. `max(0, moisture - (safeMax ?? 14))`) and
  set the oilseed heating gate from the same catalog band rather than a fixed 15%.
- **Positive regression:** a 12% sunflower lot at 25 C held 24 h raises a heating
  notice and a non-zero mycotoxin index.
- **Negative regression:** a 9% sunflower lot stays at zero risk.

### F9 - Medium - Harvest frost gate omits oilseed sunflower while its ornamental sibling is listed

- **Evidence class:** source-verified.
- **Symbols:** `engine/water-rights.ts#FROST_CROP_HARDINESS_C` (no `sunflower`;
  `sunflower_flowers: 2`), `#FROST_TENDER_CROPS`; `engine/weather.ts#frostHarvestGate`;
  `engine/crop-kill-gates.ts#hardinessThresholdC` (default 0 C for sunflower).
- **Caller chain:** harvest at a forecast below freezing -> no gate/override for
  sunflower, while the stand kill table treats it as 0 C hardy.
- **Persisted before/after:** harvest proceeds without an override and without
  persisting accepted frost quality risk.
- **Ledger/NAV effect:** post-frost grade risk is not priced or disclosed.
- **Exact fix:** add `sunflower: 0` (and keep `sunflower_flowers: 2`) to
  `FROST_CROP_HARDINESS_C`, which automatically includes it in
  `FROST_TENDER_CROPS`; keep it out of the provisional list once calibrated.
- **Positive regression:** a -2 C forecast harvest requires an explicit override.
- **Negative regression:** a 5 C forecast harvest is ungated.

### F10 - Low - Catalog `typical_final_stand_fraction` 0.9 is not applied to sunflower at planting

- **Evidence class:** source-verified.
- **Symbols:** `engine/crop-completion.ts#applyPlantCompletion`
  (`finalStandFraction` computed only for `canola`); `catalog/seed-populations.ts#seedPopulationForCrop`
  (reads the fraction for guardrails); `catalog/data/crops/sunflower.json`
  (`typical_final_stand_fraction: 0.9`).
- **Caller chain:** plant sunflower -> yield potential uses `planterPopulationFactor`
  without the 0.9 stand fraction.
- **Persisted before/after:** stand `populationFactor` and yield potential are
  higher than the catalog's typical final stand.
- **Ledger/NAV effect:** up to 10% optimistic yield ceiling.
- **Exact fix:** extend the canola special case to a general
  `typical_final_stand_fraction` application for crops whose catalog publishes
  one and whose shallower entry is intentional (or document why sunflower's 0.9
  is advisory only).
- **Positive regression:** sunflower yield potential is scaled by 0.9.
- **Negative regression:** a crop with no published fraction is unchanged.

### F11 - Low - `coop_contract` lists sunflower but `deliver_to_coop` refuses pound lots

- **Evidence class:** committed-artifact + source-verified.
- **Symbols:** `catalog/data/markets/markets.json` (`coop_contract` `crop_ids`
  includes `sunflower`); `tools/registry/community.ts#deliver_to_coop`
  (`lot.unit !== 'bu'` -> `VALIDATION_ERROR`).
- **Caller chain:** agent sees the co-op channel for sunflower, calls
  `deliver_to_coop`, gets a validation error.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** no co-op patronage can be earned on sunflower.
- **Exact fix:** either drop sunflower from `coop_contract` or extend the co-op
  delivery math to pound oilseed using `oilseedLbPerBushel` (as `sell_spot` does
  for elevator shrink).
- **Positive regression:** a pound lot delivers and patronage splits on bushel-equivalent.
- **Negative regression:** a flower bunch is still refused.

### F12 - Low - Pollination settles only as a price factor and is not disclosed in the harvest report

- **Evidence class:** source-verified.
- **Symbols:** `engine/crop-completion-harvest.ts#applyHarvestCompletion`
  (`harvestPollination` inside `settledValueFactor`); `engine/phenology.ts#dailyQualityProduct`
  (pollination excluded from the quality product; accumulated as `pollinationPct`).
- **Caller chain:** no hives -> harvest value factor 0.925.
- **Persisted before/after:** lot `valueCentsPerUnit` is lower; the harvest report
  has no pollination field.
- **Ledger/NAV effect:** revenue loss, no yield-quantity loss.
- **Exact fix:** add `pollinationFactor` to `harvestReport` (and keep it a value factor), so the loss is auditable; or apply it to quantity if the design intends a yield effect.
- **Positive regression:** the report shows 1.075 with full hives.
- **Negative regression:** zero hives shows 0.925 and the same pounds.

## Positive confirmations (not findings)

- Pound unit is authoritative for sunflower in `markets.ts#MARKET_PRICE_UNITS`,
  `spotQuoteForLot`, `sellSpotLot`, direct channels, neighbour trade and the
  specialty premium conversion (`/ oilseedLbPerBushel`).
- Combine dockage converts per-bushel price to per-pound correctly
  (`crop-completion-harvest.ts`, `combineLossFromSettings` caller).
- Night shrink converts pounds to bushel-equivalent and back
  (`drying.ts#grainNightShrinkLoss`).
- `store_grain` converts pounds to bushel-equivalent for capacity.
- Bird damage is capped at 30% and carries a grade ceiling.
- Sclerotinia is settled, not just alerted (`sclerotiniaTimingGrade`).
- Frost kill, flowering heat and planting-window/final-date pricing are live.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 (F1, F2) |
| Medium | 7 (F3-F9) |
| Low | 3 (F10-F12) |

All findings are source-verified; no runtime claim is made.
