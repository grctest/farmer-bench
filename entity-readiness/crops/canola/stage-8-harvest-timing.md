# Stage 8 — Harvest timing: right, too early, too late

Checks whether the Jul 25–Aug 15 window, 10–15% field moisture, 8–9% ideal, 8–10% safe storage, 50 lb/bu basis and 13% severe gate are consumed at settlement and shown before the combine is booked.

## Persona question

Can the agent see a drydown forecast, harvest at the right moisture, and does early/wet or late/dry canola really lose yield and grade?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Harvest window Jul 25–Aug 15 in catalog | source-verified | `canola.json:45-58` (validated at `catalog/crops.ts:113-120`) | Pass |
| 10–15% typical, 8–9% ideal, 8–10% safe, 50 lb/bu, 13% severe gate in grain-handling profile | source-verified | `catalog/data/grain-handling.json:138-158` | Pass |
| `estimateFieldHarvestMoisturePct`, `drydownMoisture`, `moistureDiscountCents` live and published | source-verified | `harvest-moisture.ts#estimateFieldHarvestMoisturePct:30`, `#estimateCalibratedHarvestMoisturePct:239`; `harvest.ts#drydownMoisture:91`, `#moistureDiscountCents:136`; `harvest.ts#moistureSettlementPreview:528`; `crop-completion.ts#estimateHarvestMoisture` | Pass |
| `moistureCoupledHarvestLossPct`, `shatterLossFactor`, `lodgingLossFactor` consumed at settlement | source-verified | `crop-completion.ts:841-872`; `harvest-moisture.ts#moistureCoupledHarvestLossPct:342`; `timing-curves.ts#shatterLossFactor:497` | Partial (`lodgingLossFactor:514` only in validity tests — CAN-14) |
| 13% severe-moisture gate enforced by every sale outlet | source-verified | `market-system.ts:1061-1072`; `markets-tool-sell-spot.ts:304-327`; `marketing-contracts.ts:1073` | Pass |
| 50 lb/bu test weight used in the moisture/grade model | source-verified | `core/units.ts:35`; `crop-quality.ts#grainTestWeightBand:864-883` filters `handling_class==='grain'` → canola (oilseed) falls back to 56 lb/bu | **Fail (CAN-03)** |
| 0.65 stand flows to realised ceiling (not inflated default) | source-verified | `canola.json:39`; `crop-completion.ts:467-470,584` populationFactor=1 at 5.5 lb/ac | **Fail (CAN-05)** |
| Early-harvest drying fee/shrink charged at elevator | source-verified | canola profile `elevator_drying_fee_cents_per_bu_per_point:null`, shrink `:null` (`grain-handling.json:148-149`); `elevator.ts#elevatorDryingFeeCents:175`, `#elevatorScaleShrink:217` | **Fail (CAN-17)** |

## Full trace

- **Public tool/action + schema:** `get_field_status` advertises seven-day predicted harvest moisture; `harvest_field` (schema `fieldId`, `machineId`, `operator`, `harvestDay`, `headerId`, `moisturePct` override, `frostQualityRisk`), `get_harvest_advice`/`moistureSettlementPreview` via logistics, `manage_storage action=dry_batch`, `sell_spot`.
- **Registration/availability:** `field-work.ts:375` harvest tool; `tools/registry/logistics.ts` previews; duplicate guard holds.
- **Handler:** `createHarvestWorkOrder` binds combine/header/operator or queues; `applyHarvestCompletion` (`crop-completion.ts:743`) requires `stand.stage==='mature'` (`:788-792`) and computes moisture, delay, loss, shatter, grade and export.
- **Engine mutation:** `biologicalYield = yieldPotential × cumulativeQuality` (`:817-820`); `harvestedYieldPerAcre = biological × (1 - moistureHarvestLoss) × calibratedShatterFactor` (`:868-872`); grade and test weight stored on lot (`:1151-1184`).
- **Scheduler/Night caller:** `scheduler/index.ts#runScheduler` completes order; market Night pass ages stored moisture/grade (`market-system.ts:293-372`).
- **Persisted state + invariants:** lot `quantity` (integer via `harvestToInventory:434-440`), `moisturePct`, `testWeight`, `grade`, `valueCents`, `harvestReport`; `state/invariants.ts:370-420` validates wet-holding/storage; `core/money.ts#assertNonNegativeInteger` for cash.
- **Observation/alert:** `get_field_status` publishes `predictedFloweringDay`, rain, crust, `waterStressKyStage`, moisture preview; `moistureSettlementPreview` exposes `moistureDiscountCents` (`observe-views.ts:400`, `logistics.ts:1469`).
- **Ledger/NAV settlement:** grade/dockage → `settledLotPriceCents` → cash; lot `valueCents` → NAV inventory.
- **Exact symbols:** `canola.json:45-58`; `grain-handling.json:138-158`; `harvest-moisture.ts:30,342`; `harvest.ts:91,136,528`; `crop-completion.ts:817,841,868,1151`; `crop-quality.ts:864`; `market-system.ts:1061`; `markets-tool-sell-spot.ts:304`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Harvest/preview/storage tools registered. |
| Reachable | Pass | Bound work orders; mature-stage gate; phase tools available. |
| Executed | Pass | Harvest computes and mints an integer lot. |
| Effective | **Fail** | Oilseed test weight and 0.65 stand ignored; 10–13% moisture has no elevator fee/shrink. |
| Observable/recoverable | Pass | Moisture forecast, preview and enabling tool for rejected wet lots. |
| Settled/durable | Pass | Lot/grade/value persist; shrink posts ledger. |
| Repeatable/economical | Partial | Second harvest works, but the realized ceiling is inflated. |

## Stage verdict

- Technical support: **Partial** — timing physics live; canola-specific test weight and stand factors missing.
- Economic viability: **Not verifiable** — source-only.
