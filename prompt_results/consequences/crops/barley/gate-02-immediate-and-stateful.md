# Gate 2 — Immediate and stateful (barley)

Verdict: **Partial.** The first material mutation is real and persisted for stand, moisture, DON, wet holding and inventory; the protein/germination branch is not persisted in the canonical zoned opening.

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for rotation/Fusarium), `realism_v1` for zone/weather seams. Runtime **not re-probed**.

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `fertilise_field`, `harvest_field`, `manage_storage` (`store/dry_batch/aerate`), `sell_spot`, `settle_elevator`, `settle_specialty_contract`, `deliver_to_coop`. |
| Registration / availability predicate | Phase-gated only (`plant_field`/`harvest_field` `*`; fertilise/spray/storage/sale `M/A/E`). No barley gate. |
| Handler | `createPlantingWorkOrder:661`, `createHarvestWorkOrder:233`, `applyFertilizerWorkOrder`, `settle_elevator:1406`, `settle_specialty_contract:807`. |
| Engine mutation | Zoned planting `src/farmbench/engine/crop-zones.ts#plantZone:485` writes `zone.cropStand` (GDD target, yield potential, valuation, planted population). Zoned harvest `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest:307` → `harvestZone:1229` mints `L-<fieldId>-<zoneId>-<crop>-Y<year>` with moisture, test weight, grade, DON, storage quality and wet clock (`crop-zones.ts:1392-1424`). |
| Scheduler / Night caller | Scheduler completion `src/farmbench/engine/scheduler/index.ts:2644-2706`; Night wet holding `src/farmbench/engine/market-system.ts:528-537`; Night shrink/heating `:602-775`; stored-quality sweep `src/farmbench/engine/agronomy.ts:2194-2201`. |
| Persisted state | `zone.cropStand`; lot `moisturePct`, `testWeight`, `grade`, `donRiskPct`, `storageQuality`, `wetHoldingHours`, `wetHoldingLimitHours`; field `residueKgHa`; straw lot `L-<order>-STRAW`; ledger postings. |
| Observation / alert | Zone stage/GDD in `buildObservation` (`src/farmbench/engine/observe.ts:4418-4438`); lot quality via `readGrainLotQuality` (`src/farmbench/engine/observe-views.ts:1267`); SILO_HEATING notice (`market-system.ts:690-699`); wet-limit notice (`market-system.ts:532-545`). |
| Recovery action | `dry_batch`/`aerate` (paid), re-spray, replant of a failed stand, feed regrade. |
| Buyer / disposal gate | `settledLotPriceCents:476`; `cropQualityRefusal:2309`. |
| Ledger / NAV settlement | Harvest ledger `postHarvestLedger` (`crop-completion-harvest.ts:475`); Night loss postings `postMarketRealizedLoss` (`market-system.ts:143`); NAV `computeNav:1032`. |
| Exact source symbol | `src/farmbench/engine/phenology.ts#createCropStand:442`; `src/farmbench/engine/crop-zones.ts#harvestZone:1229`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss:726`. |
| Evidence class | **Source-verified**; catalog values **committed-artifact**. |

## What is immediate and stateful

- A planted stand is persisted per zone with a valuation record; a failed or absent valuation yields zero NAV rather than a throw (`src/farmbench/engine/scoring.ts:1475-1499`).
- Zoned harvest persists a lot with a real DON risk from the head-blight block and a wet-holding clock above the 13% safe maximum (`crop-zone-commit.ts:575-601`).
- Night persists wet-holding hours, bin heating bushels, moisture-mixing loss and storage loss, and posts matching `losses`/`inventory` ledger entries (`market-system.ts:665-769`).

## What is not

- `field.proteinInputs` is never written by the zoned fertiliser commit (`spatial-nutrients-spray-health.ts#applyFertilizerToZones:519-582`), so protein is neither persisted nor priced in a standard run.
- The lot carries no `proteinPct` or `germinationPct` from the zoned harvest (`crop-zones.ts:1414-1424`), and no malting grade decision is made.
- Night germination decay is skipped for `malting`/`feed` lots (see Gate 3 and findings F3).
