# Gate 4 — Propagating

Sunflower failure must reach neighbouring dry beans/fields, hired hives, shared capacity/header, bins, specialty buyers and liabilities through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` of dry bean after sunflower, `manage_bees`, `spray_field`, `sell_*` tools. | `tools/registry.ts#TOOL_REGISTRY`, `catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | Neighbour/hive seams are optional; apiary contract tools require apiary domain. | `tools/registry.ts#availableToolsForState` |
| Handler | Harvest completion computes `beeHazardLoss` when insecticide is sprayed at bloom with foraging colonies. | `engine/crop-completion-harvest.ts:1007-1020`, `engine/crop-quality.ts#beeHazardYieldFactor` |
| Engine mutation | `rotationPathogenPressure` charges shared Sclerotinia inoculum to a susceptible successor; `sprayCoverageEfficacy` and drift grade neighbours. | `engine/crop-quality.ts#rotationPathogenPressure`, `engine/crop-interventions.ts#sprayCoverageEfficacy`, `#applySprayDriftComplaints` |
| Scheduler/Night caller | Night passes advance pest pressure and stored lots; shared machines bound by capacity. | `engine/pests.ts#advancePestPressure`, `engine/market-system.ts`, `engine/scheduler/capacity.ts#capacityResourcesForState` |
| Persisted state | `field.fieldHistory`, `state.apiaryContracts`, lot `storageQuality`, `state.inventory`. | `engine/state/field-state.ts`, `engine/state/herd-state.ts` |
| Observation/alert | `bloomSprayHiveRisk` advisory and pollination opportunity with `enablingTool`. | `engine/bees.ts#bloomSprayHiveRisk`, `engine/observe-alerts.ts:2181` |
| Recovery action | Paid hive booking, scouting, spray, drying/aeration. | `engine/bees.ts#pollinationFactor`, `engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | `markets-specialty.ts` applies `identityPreservedSettlementCents` and `contaminationDowngrade`. | `engine/specialty-contracts.ts#identityPreservedSettlementCents`, `tools/registry/markets-specialty.ts:1293,1382` |
| Ledger/NAV settlement | Off-farm losses post once; buyer discounts reach cash through `settledLotPriceCents`. | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/ledger.ts#postLedgerEntry` |

Verified propagation paths: (1) sunflower ↔ dry bean Sclerotinia host group through `ROTATION_PATHOGEN_HOST_GROUPS` and `refinedRotationQualityFactor`, which multiplies quality by `1 - 0.08 × pressure`; (2) bloom spray with responsive hives reduces yield through `beeHazardYieldFactor` at harvest; (3) shared bins propagate moisture spread through `binMixingSpoilageShare` at `drying.ts:302`; (4) wrong header loss reflects machinery scope, but sunflower stays in its own pound unit rather than corn's 56 lb/bu profile.

**MISSING — in-season disease propagation to a neighbouring sunflower/dry-bean stand from an infected sunflower:** `sclerotiniaDiseasePressure` is only settled for dry bean (`crop-completion-harvest.ts:984`), so a sunflower source field has no live pressure writer for neighbours. F-SF-01.

Verdict: Partially functional. Evidence class: source-verified.
