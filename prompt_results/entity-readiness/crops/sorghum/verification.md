# Verification — Sorghum (millet)

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct row; 70,000 seeds/ac; 10/38/1300 GDD |
| Reachable | Pass | standard phase/capacity/cash gates |
| Executed | Pass | work orders bind; header scope covers sorghum |
| Effective | Partial | shallow Ky and mulch live; top grade (F-SOR-02) and drought-hedge economics unprobed |
| Observable + recoverable | Pass | stage, stress and drydown published |
| Settled + durable | Pass | graded lot, receivable and NAV survive ticks |
| Repeatable + economical | Not verifiable | no sorghum-vs-corn A/B; advisory helpers (F-SOR-04) |

## Symbols opened and callers searched

Opened: catalog/crops.ts, schemas.ts, seed-populations.ts, crop JSON, grain-handling.json, varieties.ts, specialty-contracts.ts, phenology.ts, timing-curves.ts, yield.ts, crop-nutrients.ts, nutrient-demand.ts, crop-zones.ts, crop-quality.ts, harvest.ts, harvest-moisture.ts, calibrated-weather.ts, drying.ts, storage-logistics.ts, market-sale-paths.ts, elevator.ts, grade-discounts.ts, tick.ts, market-system.ts, scoring.ts, ledger.ts, state/invariants.ts, clock.ts, tools/registry/*.ts

Callers searched: isStorageSensitiveCrop, legumeNCreditForCrop, refinedRotationQualityFactor, rotationPathogenPressure, settledLotPriceCents, contractSettlementMode, etDeficitYieldFactor, grainMoistureBandsForCrop, grainTestWeightBand, harvestGrade, headerCoversCrop, waterStressFactor (no caller), lodgingLossFactor (no production caller)

## Now-fixed / resolved items

- F-SOR-01 **RESOLVED**: explicit shallow sorghum Ky replaces the fallback premise (`yield.ts#WATER_STRESS_KY.sorghum={overall:0.65}` (`:197-200`) with a comment explaining it replaces the emergent fallback; `waterStressCropIdFor('sorghum')->'sorghum'` (`:224`) and `waterStressStageFor` returns `overall` for every stage (`:263`). The hedge is shallower than corn's 1.3/1.5.)
- F-SOR-01 resolved: explicit shallow Ky (`yield.ts:197-200`) replaces the missing-entry premise.
- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- Sorghum grain-handling profile (56 lb/bu, 13-14% ideal, 13-13.5% safe, 18% severe) is present and clamped in `grainTestWeightBand`.
- `ip_sorghum` resolves to an approved SKU (`specialty-contracts.ts:757`).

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
