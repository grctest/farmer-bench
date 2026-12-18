# Stage 5 — Interaction with the enterprise (`seed-*` / variety ids)

Persona: seed `1`, `realism_v1`, canonical opening `standard`, 365-day horizon.
Evidence class: **source-verified**; runtime not re-probed.

**Stage result: Partially functional.** Planting effects reach yield potential,
quality/stress sensitivity, NAV and sale-grade identity, and dependent reads consume
persisted stand/lot truth. One trust-boundary gap (S-5) lets a caller route a
foreign-crop catalog variety into the persisted `varietyYieldFactor`.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `plant_field`, `get_variety_ranking`, `get_field_status`, `get_crop_guide`, harvest/sale read tools. |
| Reachable | Pass | Stand effects are created only through bound plant work orders; harvest sales require saleable lots. |
| Executed | Pass | Completion and harvest settlement consume persisted effect/stand/lot data. |
| Effective | **Partial** | Population/variety genuinely change yield and stress; S-5 lets an unvalidated variety id change the yield factor. |
| Observable/recoverable | Pass | Field status and harvest explain read the persisted stand, not caller labels. |
| Settled/durable | Pass | Seed cost, growing-crop NAV, harvest lot identity and sale settlement all use persisted state. |
| Repeatable/economical | Pass (support) | No seed/variety lens proves edge (Stage 8). |

## Complete trace

| Lane | Source-verified detail | Evidence class |
|---|---|---|
| Public tool/action + schema | `plant_field`; `get_field_status` (`observe`, `'*'`); `get_crop_guide`; `get_variety_ranking`; `harvest_field` and sale tools downstream. | source-verified |
| Registration + availability | `field-work.ts#fieldWorkToolEntries`; `observability.ts#observabilityToolEntries`; `observe.ts#observeToolEntries`; `registry.ts#TOOL_REGISTRY` single spread. | source-verified |
| Handler | `registry-work-order-planting.ts` builds `plantEffect` with `cropId`, `varietyEffect`, `populationFactor`, `seedLotId`, `seedQuality`, `seedUnits` (lines 1392–1415) and gates seed inventory before activation (1615–1617, 1673–1681). | source-verified |
| Engine mutation | `crop-completion.ts#applyPlantCompletion` (950–1138) turns the effect into `seedQuality`, `yieldPopulationFactor`, `annualYieldPotentialPerAcre × varietyYieldFactor`, variety-scaled stress sensitivities, `createCropStand` with variety/GDD/population; `resolveVarietyTraits` (416–449) **does** check `crop_id` for trait readback, unlike the planting handler. | source-verified |
| Scheduler/Night caller | `engine/scheduler/index.ts` activates orders and consumes seed once; `engine/crop-completion.ts#applyCropWorkOrderCompletion` persists the stand; `engine/tick.ts#runTick` runs scheduler → agronomy → markets → finance → scoring → observation. | source-verified |
| Persisted state + invariants | Stand and inventory lot carry `varietyId`/approved SKU identity through harvest: `engine/harvest.ts#harvestToInventory` stamps engine-derived variety identity onto lots; `assertStateInvariants#assertCropStands`, `#assertHistoryAndGradedLots`, `#assertLedger`. | source-verified |
| Observation/alert | `observability.ts` lines 1800–1811 publishes catalog crop yield/price/varieties; `engine/observe-views.ts#harvestExplainView` reports yield limiters from the same settlement helpers; `get_variety_ranking` ranks persisted day/soil truth. | source-verified |
| Ledger/NAV settlement | Seed expense via `seed`/`inventory` postings; growing-crop value via `crop-valuation.ts#growingCropValueCents`; lot value via `market-sale-paths.ts#settledLotPriceCents` (engine quote, not caller label). | source-verified |

## Evidence matrix

| Claim | Exact source symbol / file | Evidence class | Verdict |
|---|---|---|---|
| Seed lot identity binds the crop before planting | `input-market.ts#requireSeedInventoryForPlantOrder`, `registry-work-order-planting.ts` 1194–1207 (crop identity), 1615/1673 | source-verified | Pass |
| Dependent reads use persisted stand truth | `crop-completion.ts#applyPlantCompletion`, `observe-views.ts#harvestExplainView`, `harvest.ts#harvestToInventory` | source-verified | Pass |
| Variety affects yield and stress | `crop-completion.ts` 1065, 1077–1099; `engine/varieties.ts#rankVarieties` | source-verified | Pass |
| Trait readback is crop-checked but planting effect is not | `crop-completion.ts#resolveVarietyTraits` (421–428) vs `registry-work-order-planting.ts` 779–825 | source-verified | **S-5 (High)** |
| Harvest/sale never trusts caller price or grade | `market-sale-paths.ts#settledLotPriceCents`, `GRADE_DISCOUNTS` canonical table | source-verified | Pass |

## Findings touching this stage

S-5 (High). Exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).
