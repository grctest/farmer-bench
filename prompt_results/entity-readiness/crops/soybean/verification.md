# Verification — Soybeans

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct row/SKU, flags and single tool entries |
| Reachable | Pass | standard phase/capacity/cash gates |
| Executed | Pass | work orders bind resources and mutate stand/soil |
| Effective | Pass | legume credit, +2% rotation, Ky, shatter and sale live; storage flag now propagated |
| Observable + recoverable | Pass | flowering/pollination, stress and drydown published in field status |
| Settled + durable | Pass | graded lot, receivable and NAV survive ticks |
| Repeatable + economical | Not verifiable | no soybean-only A/B; advisory helper and low provenance (SB-02/03) |

## Symbols opened and callers searched

Opened: catalog/crops.ts, schemas.ts, seed-populations.ts, crop JSON, grain-handling.json, varieties.ts, specialty-contracts.ts, phenology.ts, timing-curves.ts, yield.ts, crop-nutrients.ts, nutrient-demand.ts, crop-zones.ts, crop-quality.ts, harvest.ts, harvest-moisture.ts, calibrated-weather.ts, drying.ts, storage-logistics.ts, market-sale-paths.ts, elevator.ts, grade-discounts.ts, tick.ts, market-system.ts, scoring.ts, ledger.ts, state/invariants.ts, clock.ts, tools/registry/*.ts

Callers searched: isStorageSensitiveCrop, legumeNCreditForCrop, refinedRotationQualityFactor, rotationPathogenPressure, settledLotPriceCents, contractSettlementMode, etDeficitYieldFactor, grainMoistureBandsForCrop, grainTestWeightBand, harvestGrade, headerCoversCrop, waterStressFactor (no caller), lodgingLossFactor (no production caller)

## Now-fixed / resolved items

- SB-01 **RESOLVED**: storage_sensitive mirror now covers soybean (`STORAGE_SENSITIVE_CROP_IDS` lists barley/canola/corn/corn_early/dry_bean/oats/sorghum/soybean/sunflower/winter_wheat (`catalog/crops.ts:250-261`) with a load-time flag/mirror assertion (`crops.ts:133-140`); `isStorageSensitiveCrop` is consumed by `crop-quality.ts#grainGradeAfterStorageDays` (`:1198,:1224,:1863-1872`) and `market-system.ts` (`:129`).)
- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- The 40 lb/ac legume N credit and +2% rotation quality are consumed by live code: `crop-completion-harvest.ts:558` and `crop-quality.ts#refinedRotationQualityFactor` (`:582`) via `agronomy.ts:1503`; canola-only exclusion at `crop-quality.ts:571-578`.
- The 0.5 bu/ac soybean shatter rule is live in `calibrated-weather.ts#soybeanShatterBushelsPerAcre:471-479` consumed at `crop-completion-harvest.ts:533`; calibrated drydown/EMC is in `calibrated-weather.ts:404-417`.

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
