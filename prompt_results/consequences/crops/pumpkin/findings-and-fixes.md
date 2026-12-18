# Findings and fixes — pumpkin

Severity per the shared consequence contract as applied in this audit: **Critical** = a consequence that cannot occur at all, or an unbounded mint/loss; **High** = a documented gate bypassed or a settlement in the wrong direction with material money; **Medium** = a bounded mispricing or an observation/settlement mismatch; **Low** = metadata, readout or a narrow bypass. All findings are source-verified; none was runtime-probed. Prior reports are historical only.

## Resolved since prior audit

| Prior finding | Status | Evidence |
|---|---|---|
| prior-F1 (Medium) — no dedicated pollination alert during bloom | **Resolved.** `engine/observe-alerts.ts#fieldDecisionProjection` now publishes a `pollination` block with `factor`, `shortfallPct`, `requiredHivesPerAcre`, `bloomSprayHiveRisk` and `enablingTool: manage_bees` (lines 4051-4064), and `tools/work-order-label-checks.ts` warns `POLLINATOR_ADJACENCY` before a bloom spray (lines 191-219). | source-verified |
| prior-F2 (Low) — holding temperature observed through storage status, not a lot-level alert | **Still open.** The storage slice now publishes a produce row with `holdingTempC`, `holdingRhPct`, `storageLossPct`, `holdingWindowExceeded` and `enablingTool: hold_produce` (`engine/observe-views-slices.ts:167-246`), but there is still no lot-level cold/warm holding alert. See F-03. | source-verified |
| prior-F3 (Low) — contract gate is strict for pumpkin | **Still open by design.** `CONTRACT_SALE_STRICT_CROPS` includes pumpkin (`engine/timing-curves.ts:1069-1072`); `contractSaleMode` returns `no_contract` and `settledLotPriceCents` refuses (`engine/market-sale-paths.ts:582-587`). No fix; documented so it is not reported as a missing sale path. See F-13 for the token-contract weakness. | source-verified |

## Findings

### F-00 (Critical) — No machine can be bound to a pumpkin harvest in the default zoned run

- **Where:** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (crop-scope block 520-560); `src/farmbench/catalog/data/equipment.json` (`combine_class7`/`combine_class9` publish `crop_scope: []`; no machine lists `pumpkin`); `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (675-979) → `maybeActivateCropWorkOrder`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (333-526); `src/farmbench/tools/registry/machinery/hire-contractor.ts` (866-994); `src/farmbench/engine/crop-zone-commit.ts#writeZones` (211-240).
- **Caller chain:** `harvest_field` → zoned field (the opening `F-001` always has zones) → `createZonedHarvestWorkOrder` → `maybeActivateCropWorkOrder` → `bindRunnableCropWorkOrder` tries every free machine → `activateOperationWorkOrder` → `machineCapabilityVerdict`. Every attempt is refused for pumpkin: every catalog machine has a defined `crop_scope` (schema requires it), `headerCoversCrop([], 'pumpkin')` is false, and no header/specialist lists pumpkin. The order is left `QUEUED` and dispatch re-runs the same verdict. The contractor harvest branch bypasses the verdict but is gated on `field.cropStand`, and zoned planting writes only `zone.cropStand`.
- **Before:** `F-001`, a mature pumpkin zone, a combine and headers owned, a booked hand crew.
- **After:** no harvest order can activate; the stand stays, no pumpkin lot is minted, and the whole holding/sale chain (F-03, F-06, F-07, F-13) has no input lot.
- **Ledger/NAV effect:** no harvest cash/lot; the stand remains in growing-crop NAV. The hand-crew cost is moot because the work never runs.
- **Exact fix:** publish a pumpkin-covering harvest capacity row (a hand-pick crew/implement with `capabilities: ['harvest']` and `crop_scope` including `pumpkin`) and let `bindRunnableCropWorkOrder` bind it; or make empty `crop_scope` mean "general" consistently with `createHarvestWorkOrder`; and let the contractor/zonal path harvest per-zone stands. Keep the header-scope refusal for genuinely wrong implements.
- **Positive regression:** a mature pumpkin zone plus the pumpkin-covering implement → the order activates and `applyZoneDECommit` mints the lot.
- **Negative regression:** a combine with no covering header → `CROP_SCOPE_MISMATCH`; a corn header on a pumpkin zone → `IMPLEMENT_INCOMPATIBLE`.

### F-01 (High) — `fresh_pumpkin` pays its premium on chilled/rotted/immature lots and its documents are unverified strings

- **Where:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`fresh_pumpkin`, lines 888-912); `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (documents 997-1038, grade 1255-1262, premium 1354-1403, settlement 1598-1636); `#file_specialty_document` (562-615); `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` (1190-1263).
- **Caller chain:** `sign_specialty_contract` → `file_specialty_document` × 3 → `settle_specialty_contract(lotId)` → `settledLotPriceCents` → `identityPreservedSettlementCents` → `postSpecialtySettlement` → `postLedgerEntry`.
- **Before:** a pumpkin lot of 10,000 lb held warm to `grade: 'rotted'`, `storageLossPct: 0.22`, `valueCents: 31,200`; no contract.
- **After:** the three documents are filed as strings, `usesPersistedGates` is true, every `fresh_pumpkin` identity gate is vacuously met (the programme names no SKU, isolation, cleanout, off-type or audit document), `passedSpec` is true, and settlement pays `10,000 × 3.12 ¢` commodity plus `10,000 × 1 ¢` premium = 41,200 ¢. A sound lot of the same size would receive 50,000 ¢, so the rotted lot keeps the full premium. A corn lot can also settle under `fresh_pumpkin` (no `allowedCropIds`, and the unit/crop gate only runs for florist or flower lots).
- **Ledger/NAV effect:** cash and `crop_sales` +41,200; inventory −31,200; NAV +10,000 for a premium the published trap says a chilled/rotted lot must lose.
- **Exact fix:** in `settle_specialty_contract`, derive an acceptance grade from the persisted lot (`grade`, `storageQuality.chillingPct`, `storageLossPct`, holding window) and refuse or zero the premium for `chilled`/`rotted`/`immature`/`C`/`B`; make each `fresh_pumpkin` document evidence-derived (`cool_holding_log` from persisted holding readings inside 10-13 C/70-75 %, `hand_harvest_labour_record` from a covering `bookCustomCrew` booking, `grade_certificate` from a persisted grade); add `allowedCropIds: ['pumpkin']` and enforce programme-crop matching for every programme, not only florist/flower lots; and set the programme `unit` to `lb` so `settlementUnit` is honest.
- **Positive regression:** hold at 12 C/72 % for 10 days, book the 3-picker crew, graded A → `fresh_pumpkin` settles at commodity + 1 ¢/lb with `settlementUnit: 'lb'`.
- **Negative regression:** hold at 5 C (`chillingPct > 0`) or 14+ days (`rotted`) → premium 0 or `CROP_QUALITY_REFUSED`, cash strictly below the positive case; a corn lot under `fresh_pumpkin` → refused.

### F-02 (High) — the hand-pick crew requirement is bypassable on the zoned and activation paths

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (crew gate 577-601) versus `#createZonedHarvestWorkOrder` (675-979, no crew gate); `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (132-1040, no crew gate); `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` (169-197); `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` (117-200).
- **Caller chain:** `harvest_field` → zoned field (the opening field always has zones) → `createZonedHarvestWorkOrder` → `maybeActivateCropWorkOrder` → `bindRunnableCropWorkOrder`/`activateOperationWorkOrder` → scheduler completes → `applyHarvestCompletion`. No hand labour is charged at completion (only the flower path posts `cutLabourCents`).
- **Before:** `F-001`, 40 ac mature pumpkin, cash 10,000,000 ¢, no crew booking.
- **After:** once a machine can bind (after F-00's fix, or an unzoned whole-field stand), the zoned/activation path completes the harvest with no crew and no `contractor_expense`. The intended cost is `max(45,000 ¢/day, 12,000 ¢/ac × 40) = 480,000 ¢`.
- **Ledger/NAV effect:** up to 480,000 ¢ of real cost avoided per 40-acre one-day booking; cash stays 10,000,000 instead of 9,520,000. (The default run cannot reach this mint today because of F-00, which is why the crew bypass is High rather than Critical.)
- **Exact fix:** run `handHarvestCrewCovers` (or an equivalent state-derived crew check) in `activateOperationWorkOrder` and at dispatch for every crop in `HAND_HARVEST_LABOUR`, and/or charge the published hand labour at harvest completion from the same authority; make the zoned path execute the same gate as the whole-field path.
- **Positive regression:** book a covering crew (crewSize ≥ 3, day inside the window) → the order activates and `contractor_expense` posts 480,000 ¢.
- **Negative regression:** no crew → `HAND_HARVEST_CREW_REQUIRED` at booking and at activation; no lot is minted.

### F-03 (Medium) — produce holding conditions are caller-recorded, not state-derived

- **Where:** `src/farmbench/tools/registry/storage.ts#hold_produce` (3126-3224); `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` (798-847); `#advanceStoredCropQuality` produce branch (1410-1452).
- **Caller chain:** `hold_produce(lotId, temperatureC, relativeHumidityPct)` writes `storageQuality`; the Night agronomy pass (`engine/agronomy.ts:2194-2201`) applies the loss.
- **Before:** a harvested pumpkin lot carries the harvest defaults `holdingTempC: 11.5`, `holdingRhPct: 72.5`, `storageLossPct: 0`.
- **After:** `hold_produce(4, 95)` persists 4 C/95 %; the next Night computes `chill = 0.24`, `wet = 0.20`, `chillingPct = 24`, grade `chilled`, value × ~0.5. `hold_produce(12, 72)` instead keeps only the base loss. No structure or weather derives the reading, and there is no cost.
- **Ledger/NAV effect:** the lot's `valueCents` and therefore inventory NAV swing by up to ~50 % on a caller-supplied reading; no ledger entry prices the "re-cool".
- **Exact fix:** require a linked storage/cooler structure or derive the reading from its setpoints or ambient weather; reject a produce lot with no storage structure; persist reading provenance; cap caller claims against the structure's setpoints.
- **Positive regression:** a lot in a cooler set to 4 C records 4 C and pays chilling; a lot at 12 C records 12 C and does not.
- **Negative regression:** a caller claims 12 C while the linked structure is at 4 C → the engine reading wins and chilling applies.

### F-04 (Medium) — pollination is applied twice, and the harvest gate reads harvest-day hives and weather instead of the bloom record

- **Where:** `src/farmbench/engine/phenology.ts#advanceCropStandTick` (818-824); `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` (217-249) called at 1323-1330; `src/farmbench/engine/agronomy.ts` flowering hive read (1393-1412).
- **Caller chain:** flowering tick → biologicalYield × pollinationFactor; harvest completion → settledValueFactor × harvestPollinationValueFactor (same `canonicalPollinationFactor` but with the harvest day's hive count and weather).
- **Before:** pumpkin flowering with 30 colonies at 80 % health on 40 ac (`coverage = 24/40 = 0.6`, forage ≈ 1) → factor ≈ 1.03 on growth.
- **After:** at harvest (no active contract, no rented hives that day) the value factor is 0.85, so the combined outcome is ≈ 0.8755 instead of ≈ 1.03; a farm that keeps hives through harvest instead gets ≈ 1.06.
- **Ledger/NAV effect:** the lot's per-unit value swings by the second application; a well-pollinated bloom can still pay the unpollinated harvest penalty.
- **Exact fix:** one pollination authority. Read the stand's persisted bloom-time pollination from `qualityHistory` at harvest (or do not reapply), and do not use harvest-day hive counts/weather for a service that happened at bloom.
- **Positive regression:** hives present through bloom → harvest value reflects the same ≈ 1.03; no second penalty.
- **Negative regression:** no hives → both gates agree at 0.85 exactly once.

### F-05 (Medium) — frost fruit-injury is a 14-day lookback, not a persisted injury, so post-maturity frost memory silently heals

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts` (frost-night count 790-799, injury 901-907, report 1513-1515); `src/farmbench/engine/crop-zone-commit.ts` (408-432); `src/farmbench/engine/observe-alerts.ts` (1564-1584); `src/farmbench/engine/crop-quality.ts#pumpkinFrostInjuryPct` (2166-2173); `src/farmbench/engine/phenology.ts` `frostDamagePct` (287); `src/farmbench/engine/crop-zones.ts#withStandTelemetry` (1802-1814).
- **Caller chain:** agronomy kill/telemetry writes `frostDamagePct` while the stage is non-mature; harvest recomputes frost nights from the last 14 days of seeded weather and ignores the stand field.
- **Before:** a mature stand survived a hard frost 20 days before the cut, with persisted `frostDamagePct: 80`.
- **After:** the 14-day window contains no sub −1 C night → `pumpkinFrostInjuryPct` returns 0 → no quantity factor, no B/C ceiling, no frost value haircut. Waiting heals the loss.
- **Ledger/NAV effect:** the harvested lot keeps full quantity and grade; the growing-crop NAV was already reduced while the stand was non-mature only.
- **Exact fix:** accrue pumpkin fruit injury on the stand at each frost night (bounded 0-40), persist it cumulatively, and settle from that value; keep the lookback only as a display. Use the field-frost authority, not the regional seed, for the observation.
- **Positive regression:** harvest within 14 days of frost → the same injury is priced.
- **Negative regression:** harvest 20 days after frost → the same injury is still priced; no healing.

### F-06 (Medium) — the produce `rotted` grade is not in `UNSOUND_LOT_GRADES` (`rotten` is the dead spelling)

- **Where:** `src/farmbench/engine/crop-quality.ts:845` (writer `grade = chilled ? 'chilled' : lossPct >= 0.2 ? 'rotted' : null`); `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` (530-539).
- **Caller chain:** Night holding → lot `grade: 'rotted'` → `lotGradeHoldQuarantineBlock` at sale/donation/consumption → no match.
- **Before:** a pumpkin lot with `grade: 'rotted'`, `storageLossPct: 0.22`.
- **After:** the donation gate returns null and `donate` accepts and removes it as a "sound unsellable" lot; `sell_direct` accepts it too. `'rotten'` in the set is written by nobody.
- **Ledger/NAV effect:** no cash mint, but a rotted lot is transferred to a food bank and its book value is written off; standing is granted.
- **Exact fix:** add `'rotted'` to `UNSOUND_LOT_GRADES` (or normalise the produce writer to `'rotten'`); keep `'chilled'` priced but not unsound.
- **Positive regression:** a rotted lot → `UNSOUND_LOT` with a disposal/sample path, refused at donation.
- **Negative regression:** a chilled (not rotted) lot → still saleable at its discount, not blocked.

### F-07 (Medium) — `manage_storage action=move` lets a produce lot enter a bushel grain bin and counts pounds as bushels

- **Where:** `src/farmbench/tools/registry/storage.ts#moveStorageLot` (1868-2047); `#storageToolEntries` `store_grain` produce refusal (`NON_GRAIN_STORAGE_PROFILE`, 2448-2477).
- **Caller chain:** `manage_storage(action: 'move', lotId, structureId)` → `rootMoveResult` returns null for a non-root lot → grain branch → `transferGrainLot`.
- **Before:** pumpkin lot 10,000 lb with no `storageStructureId`.
- **After:** `storageStructureId` is stamped and 10,000 lb is summed as 10,000 bu against bin capacity; bin-mixing and handling-class gates that `store_grain` applies are skipped. Co-storage quality does not spread (produce is excluded), but capacity and the "produce is not grain-bin stored" rule are violated.
- **Ledger/NAV effect:** none directly; it can block real grain from a bin and leaves a produce lot in a grain structure that the storage slice then treats as binned.
- **Exact fix:** reject a produce/`handlingClass` mismatch in `moveStorageLot` exactly as `store_grain` does, and run the same bin-mixing and unit conversion gates.
- **Positive regression:** a grain lot moves between bins with capacity enforced.
- **Negative regression:** a pumpkin lot moved into a grain bin → `NON_GRAIN_STORAGE_PROFILE` (or a produce-specific structure required), no `storageStructureId` stamped.

### F-08 (Medium) — pumpkin has no water-stress Ky entry, so its catalog `water_sensitivity_peak: fruit set` has no ET-deficit consequence

- **Where:** `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (199-221), `#waterStressCropIdFor` (226-250); `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual` (218-261).
- **Caller chain:** agronomy tick → `waterStressCropIdFor('pumpkin')` → `undefined` → `etWaterQualityFactor` returns the legacy water channel unchanged.
- **Before/after:** a drought at pumpkin fruit set never applies `1 - Ky × (1 - ETa/ETm)`; irrigation has no stage-specific Ky value to protect. The generic soil-water quality channel still applies.
- **Ledger/NAV effect:** the yield effect is missing, so irrigation spending at fruit set has less value than the catalog claim implies.
- **Exact fix:** add a `pumpkin` entry to `WATER_STRESS_KY` (at least `overall`, with a `flowering`/fruit-set band) and map it in `waterStressCropIdFor`; pin it with a band test.
- **Positive regression:** ET deficit at flowering with Ky 1.2 yields strictly less than at Ky 0.5.
- **Negative regression:** non-pumpkin crops keep their current factors bit-identically.

### F-09 (Medium) — the pumpkin frost alert reads a hardcoded `'farmbench'` weather seed instead of the run seed

- **Where:** `src/farmbench/engine/observe-alerts.ts` (import alias 279; count 1568-1571).
- **Caller chain:** `fieldDecisionProjection(field, state)` → `environmentalReadinessAlerts` path → `dailyWeatherForDay('farmbench', day)`.
- **Before/after:** for a run seeded `1` (or any non-`farmbench` seed), the alert's sub −1 C night count comes from a different weather stream than `harvest_field`/`harvestExplainView`, which use the run seed. The alert can be absent when settlement prices frost injury, or present when it does not.
- **Ledger/NAV effect:** no direct posting; it is an observation/settlement mismatch that hides or invents a harvest risk.
- **Exact fix:** thread the run seed into the observation (or read the persisted stand `frostDamagePct`/field weather), and use one frost authority for alert and settlement.
- **Positive regression:** with seed `1`, the alert's night count equals the count used by the harvest overlay on the same day.
- **Negative regression:** a seed with no frost nights produces no alert and no injury.

### F-10 (Low) — direct-channel daily capacity is counted per crop, not per channel

- **Where:** `src/farmbench/engine/direct-channels.ts#directSalesCounterKey` (16-22); `src/farmbench/tools/registry/market-channels.ts#sell_direct` (933-960, 1314-1335).
- **Caller chain:** `sell_direct(channel, crop, qty)` → key `channel:crop:unit` → `directCapacityRemaining(channel.daily_capacity_units, soldToday)`.
- **Before/after:** selling 600 units of pumpkin at `direct_csa` leaves the full 600-unit cap available to a neighbouring potato/corn lot at the same channel, even though `daily_capacity_units` is a channel field.
- **Ledger/NAV effect:** none directly; it over-sells the buyer's assumed daily capacity and removes the adjacent-stand buyer coupling.
- **Exact fix:** key the capacity counter by channel (or declare capacity per crop in the catalog) and share it across crops.
- **Positive regression:** two crops sold at one channel consume one cap.
- **Negative regression:** separate channels keep separate caps.

### F-11 (Low) — post-harvest grading pays its value premium even when the line caps the lot at C/chilled

- **Where:** `src/farmbench/engine/postharvest.ts#processHarvestLot` (616-626, 643-651, 676-699); `#postharvestProduceGrade` (107-126).
- **Caller chain:** `process_harvest_lot(lotId, lineId)` → capped grade → `processedValue = valuePerKg × keptKg × (1 + premiumPct)` → `inventory` debit / `other_income` credit.
- **Before/after:** a pumpkin lot with `storageLossPct ≥ 0.25` is graded `C` but still receives the hydro-cooler/forced-air/grader premium (12/10/22 %) and an `other_income` credit.
- **Ledger/NAV effect:** a premium is booked on a lot the same function says is grade C; the graded lot's NAV exceeds the source lot's despite worse quality.
- **Exact fix:** scale the premium by the resolved grade (zero at C/chilled), or resolve the premium from the persisted grade rather than the line profile alone.
- **Positive regression:** an A-grade lot earns the line premium.
- **Negative regression:** a C-grade lot earns zero premium and no `other_income` credit.

### F-12 (Low) — the `immature` pumpkin grade and the rough-handling bruise input have no live caller

- **Where:** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (1106-1115, 884-905); `src/farmbench/engine/harvest.ts#harvestToInventory` (112-113, 861-876); `src/farmbench/tools/registry-work-order-harvest.ts` mature gate (282-297).
- **Caller chain:** `harvest_field` refuses a non-mature stand, so `harvestQualityOverlay` always sees `mature: true`; no caller ever passes `handHarvestHandling` or `diggerTypeId`/`stoneStatePct` from the harvest completion.
- **Before/after:** the `immature` grade can appear in the pre-harvest explain block but never on a minted lot; rough hand-picking never adds the 18 % bruise, so the pumpkin bruise ceiling is unreachable (the lot only gets the fixed 2 % + rock/delay bruise).
- **Ledger/NAV effect:** none; the intended bruise/immature consequence is simply absent.
- **Exact fix:** either wire a real handling choice into the harvest action (and pass it to both overlay and mint), or delete the dead inputs and document the fixed bruise basis.
- **Positive regression:** a rough-handling harvest → 18 % bruise → B/C ceiling at every outlet.
- **Negative regression:** careful harvest → no added bruise.

### F-13 (Low) — any open contract satisfies the strict pumpkin sale gate, regardless of buyer, quantity or outlet

- **Where:** `src/farmbench/engine/market-sale-paths.ts#hasOpenBuyerContract` (135-142), used at 126-132 and by `sell_spot`/`sell_direct` via `lotQualityPricingInputs`; `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` (1069-1072).
- **Caller chain:** `sign_marketing_contract(crop: pumpkin, buyer: direct_csa, qty: 1)` → `market.contracts` open → `sell_spot` at the elevator is allowed for an unlimited pumpkin quantity.
- **Before/after:** no contract → `NO_CONTRACT`; a 1 lb direct-CSA contract → the elevator spot sale settles the whole lot.
- **Ledger/NAV effect:** none directly; the contract creates a real 1 lb delivery obligation at the Night settlement while the gate was unlocked.
- **Exact fix:** bind the strict gate to the outlet's channel and to the contract's remaining quantity, or require a specialty contract whose programme matches the crop.
- **Positive regression:** a matching, sufficient contract unlocks the sale.
- **Negative regression:** a token or wrong-outlet contract leaves `NO_CONTRACT`.
