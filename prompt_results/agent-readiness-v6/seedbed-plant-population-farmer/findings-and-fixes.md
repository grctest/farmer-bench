# Findings and fixes - seedbed and plant-population farmer

Ranked, source-verified against current source. No runtime probe.

Counts: **Critical 0, High 1, Medium 2, Low 1**.

Prior ids (P5-*, SP-*) were historical hints. SP-03 re-derives as resolved (`crustingEmergenceLossFraction` gets the real texture; the loam-hardcoded wrapper is deprecated, `src/farmbench/engine/timing-curves.ts:230-244`).

---

## F-SP-01 - Zoned planting trusts a caller `seedSkuId` at the signed-programme gate and persists it as lot identity (High)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (`:2048-2055` gate, `:2110-2112` persisted effectData), downstream `src/farmbench/engine/crop-zones.ts:576-578` and `src/farmbench/engine/state/realism-contracts.ts:38`.
- Why: the whole-field path derives the SKU from the named seed lot's product id or `seedProductId` (`registry-work-order-planting.ts:1252-1275`), but the zoned path reads `input['seedSkuId']` verbatim when it is a string, uses it for `seedSkuGateMet`, and copies it into `effectData.seedSkuId`. An agent holding an unapproved seed lot can pass an approved SKU string, clear the programme gate, and have the forged identity persisted on the zone stand. This is a caller-trusted identity at a compliance gate.
- Exact fix: derive the SKU from the seed lot (`state.inventory.find(lot => lot.id === seedLotId)?.productId`) or `seed-<cropId>`, exactly as the whole-field path; echo any caller value as `ignoredArgs` and never persist it.
- Positive regression: zoned planting of an unapproved corn lot with `seedSkuId: 'seed-corn'` is refused `UNKNOWN_PRODUCT` naming the lot's real SKU.
- Negative regression: a legitimate approved lot still plants, and the stored `seedSkuId` equals the lot's `productId`.

## F-SP-02 - No catalog-default target population, so the thin-stand and replant alerts are dead by default (Medium, prior SP-01)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (`:1118-1123`), `src/farmbench/engine/phenology.ts#createCropStand` (`:410-419`), thin-stand alert `src/farmbench/engine/observe-alerts.ts:1239-1248`.
- Why: for every crop except canola, `targetPlantsPerAcre` is stamped only when the caller passed `targetPopulationPerAcre`; without it `createCropStand` never stamps `emergedPlantsPerAcre` either, and the alert requires both. A default planting therefore cannot produce the advertised early warning or drive `replantRecommended`; only an agent that already knows to pass a target gets the mechanic. The catalog band is available through `get_seed_population_guide` (`src/farmbench/tools/registry/w3-read-tools.ts:351-380`).
- Exact fix: derive the default target from the crop catalog (`typical_final_stand_fraction` x planted rate - the same source canola uses) in `applyPlantCompletion`, and keep an explicit caller target authoritative.
- Positive regression: planting corn with default args stamps a catalog-derived target, and a simulated 60% emergence raises the alert naming `get_replant_advice`.
- Negative regression: a healthy 95% stand raises no alert, and an explicit caller target still wins.

## F-SP-03 - Planter-setup validation is substring-based and silently dropped on the zoned path (Medium, prior SP-02)

- Evidence class: source-verified.
- Exact location: whole-field checks `registry-work-order-planting.ts:1202-1251`; zoned path `:2030-2130` (no validation or persistence of depth, downforce, plate, meter, tender, weight, tyre; only `populationFactor` echoed as ignored at `:2196-2204`); downstream consumer `src/farmbench/engine/crop-completion.ts#plateMeterEstablishmentFactor`.
- Why: `seedPlateId.toLowerCase().includes(cropId)` accepts a fabricated token such as `corn_whatever`, and omitting the plate is neutral. On a zoned field the same arguments are neither validated nor copied into each zone's effectData, so the establishment penalties never apply there and the caller's setup choices are silently lost.
- Exact fix: validate against the catalog's real plate/meter ids for the crop and machine instead of substring matching; fan the setup fields into each zone's effectData or reject/echo them as `ignoredArgs` on the zoned path.
- Positive regression: an unknown plate id returns `PLATE_MISMATCH`; zoned planting with `downForcePsi` prices it in settlement or reports it in `ignoredArgs`.
- Negative regression: the correct catalog plate and a valid downforce still plant, with non-zoned behavior unchanged.

## F-SP-04 - Partial seed inventory is not consumed; full provisional cash cost is charged while stock remains (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry-work-order-planting.ts#resolveSeedInventory` (`:434-461`), `#postPlantingSeedExpense` (`:504-571`).
- Why: on the whole-field path inventory is consumed only when `matchingSeedQty >= seedUnits`; with half the seed in stock the handler posts the full provisional seed expense to cash and leaves the existing lots untouched, so the covered half is paid twice (cash now, leftover later). The zoned path uses `consumeSeedInventoryForPlantOrder` after a full-stock gate and does not have this half-paid state.
- Exact fix: consume `min(matchingSeedQty, seedUnits)` and charge only the remainder in cash.
- Positive regression: ordering 100 units with 50 in stock posts 50 units of inventory credit and 50 units of cash.
- Negative regression: zero stock keeps the current full-cash path, and full stock posts no cash.

---

## Not filed (checked and cleared)

- SP-03: crusting loss uses actual texture; the deprecated wrapper is labelled.
- Seed-rate units: converted through `seedRateSeedsPerAcre`; the crop loader asserts populations.
- Trafficability: blocked work names the operation and honours `trafficOverride` with priced mud wear/fuel.
- Queued orders: no stand is created and no seed is charged until a machine/operator binds.
- Frost/replant: a replant is gated on a failed stand or recorded recommendation, and recovery is explicit.
