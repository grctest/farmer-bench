# Verification — Dry beans

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct row; 105,000 seeds/ac; 0.875 stand; storage_sensitive |
| Reachable | Pass | standard phase/capacity/cash gates |
| Executed | Pass | work orders bind; grain header covers dry_bean |
| Effective | Partial | Sclerotinia/drying ceiling live; no specialty programme (F-BEAN-03); stage-key drift (F-BEAN-02) |
| Observable + recoverable | Pass | stage, disease pressure and drydown published |
| Settled + durable | Pass | graded lot, receivable and NAV survive ticks |
| Repeatable + economical | Not verifiable | no 3-year rotation A/B; storage path not probed (F-BEAN-04) |

## Symbols opened and callers searched

Opened: catalog/crops.ts, schemas.ts, seed-populations.ts, crop JSON, grain-handling.json, varieties.ts, specialty-contracts.ts, phenology.ts, timing-curves.ts, yield.ts, crop-nutrients.ts, nutrient-demand.ts, crop-zones.ts, crop-quality.ts, harvest.ts, harvest-moisture.ts, calibrated-weather.ts, drying.ts, storage-logistics.ts, market-sale-paths.ts, elevator.ts, grade-discounts.ts, tick.ts, market-system.ts, scoring.ts, ledger.ts, state/invariants.ts, clock.ts, tools/registry/*.ts

Callers searched: isStorageSensitiveCrop, legumeNCreditForCrop, refinedRotationQualityFactor, rotationPathogenPressure, settledLotPriceCents, contractSettlementMode, etDeficitYieldFactor, grainMoistureBandsForCrop, grainTestWeightBand, harvestGrade, headerCoversCrop, waterStressFactor (no caller), lodgingLossFactor (no production caller)

## Now-fixed / resolved items

- F-BEAN-01 **RESOLVED**: 35 C drying-air ceiling now enforced (`drying.ts#MAX_DRYING_AIR_TEMP_C=35` (`:1030`) with `#effectiveDryingAirTempC` (`:1038`), `#heatDamageShare` (`:1053`) and `#dryingHeatDamageApplies` (`:1082`), with live callers in `tools/registry/storage.ts`.)
- F-BEAN-01 resolved: 35 C ceiling enforced (`drying.ts:1030,1038,1053,1082`; `tools/registry/storage.ts`).
- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- Shared Sclerotinia pressure with sunflower is explicit in `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1311` with a 3-year dry-bean interval (`:1320`).
- The 60 lb/bu grain profile, 15% safe moisture and `storage_sensitive` branch are live (`grain-handling.json`, `catalog/crops.ts:250-261`).

## What was NOT verified

No fixed-seed dispatcher probe (not authorized); runtime is **not re-probed** and no tool-call success is claimed. No `bun test`, full check chain, or live model provider was run. No source, test, catalog, config, `lat.md/`, prompt, golden/reference artifact, or folder outside the eight assigned was modified.

## Evidence-class ledger

| Claim | Class |
|---|---|
| Published profiles, handler mutations, settlement and observation wiring | **source-verified** |
| 365-day/1,460-tick horizon, standard ruleset and seed results | **committed-artifact** (`docs/reference/scripted-year-baseline.json`); not proof of this entity |
| Prior audit verdicts and finding IDs | **historical**; re-derived against current source |
| Any fixed-seed dispatcher or sale result | **not present** — no **runtime-probed** evidence |

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
