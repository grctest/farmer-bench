# Stage 1 — Identity, catalog and discovery (`sugar_beet`)

**Result: fully functional.** Gates E R X F O S P pass. Evidence: source-verified (no runtime probe).
Related finding: `SB26-08` (Low, provenance disclosure).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `sugar_beet` / "Sugar beets" catalog row loads and resolves | `catalog/crops.ts#loadCropCatalog` (#19), `#findCropDefinition` (#236), `catalog/loader.ts#258`; canonical-id guard via `schemas.ts#CROP_IDS` | source-verified |
| 55,000 seeds/ac, 0.65 final stand, 34 L/ha FS25 reference | `catalog/data/crops/sugar_beet.json#planting`; `catalog/seed-populations.ts#seedPopulationForCrop` (#229) | committed-artifact + source-verified |
| 1,550 °C-days at 4.4/30 °C, no vernalization; second-highest target | `sugar_beet.json#gdd`; `catalog/data/realism/calibration.json#78`; `catalog/data/crops/README.md#51` | committed-artifact |
| `root_crop` flag, `SPECIALTY_CROP_IDS`, `CONTRACT_GATED_CROPS` membership | `catalog/crops.ts#219-246`; `engine/timing-curves.ts#1042-1067` (set contains `sugar_beet`) | source-verified |
| Final planting day 130 published | `engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS` (#960-968) → `FINAL_PLANTING_DAYS` (#982) → `finalPlantingDayForCrop` (#994) | source-verified |
| Root profile: 75% moisture, 240–720 h holding (20-day clamp), frost-protection note | `catalog/data/grain-handling.json#profiles[sugar_beet]`; `engine/crop-quality.ts#rootHoldingDays` (#361-382) | committed-artifact + source-verified |
| Coop contract terms exist at the crop/buyer layer | `sugar_beet.json#base_price` (4,800¢/t, `cooperative_contract`), `markets.json#channels[coop_contract]`; **no** `SPECIALTY_PROGRAMME_TERMS` sugar-beet row | source-verified (qualification: see `SB26-01`) |
| Guide/window/stage/forecast exposure | `tools/registry/observability.ts#get_crop_guide` (#1674), `#get_field_status` (#498) | source-verified |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `get_crop_guide` (`observability.ts#1674`) and `get_field_status` (#498), both read tools; schemas are the closed registry schemas built by `registry.ts#844-905` and exported by `exportToolSchemas` (#1157). Crop guide includes `gdd`, `seedRates`, `typicalFinalStandFraction`, `fs25ReferenceSeedRate`, `nitrogenReferenceLbAc`, `flags`, `rootCrop`, `rootContractTerms`, `plantingWindow`, `optimalWindow`, `finalPlantingDay`, `harvestWindow`, `yieldCeiling`, `basePrice` (#1780-1856). |
| Registration / availability | Single named registry entry per tool; `TOOL_REGISTRY` uniqueness asserted (#908-917); `isAgentAdmitted` (#962) filters placeholders; `availableToolsForState` (#1054) applies phase/prereq/state gates. |
| Handler → mutation | Read-only handlers project catalog + state; the crop stand is created by `engine/phenology.ts#createCropStand` through the plant work-order completion, not by the read tools. |
| Scheduler / Night caller | None required for discovery; `engine/agronomy.ts#createAgronomySystem` advances the stand once a plant order settles. |
| Persisted state / invariant | Catalog is immutable after load; `CROP_IDS` guard prevents forged ids; `assertStateInvariants` (`state/invariants.ts#127`) validates field/stand state. |
| Observation / alert | `get_field_status` publishes the sugar-beet projection `sugarContentPct`, `tarePct`, `grade`, `valueFactor`, `rootBulkingStage` (`observability.ts#987-1004`) and contract-settlement mode (#831-855). |
| Ledger / NAV | No settlement at discovery; `scoreFarmRun` (`engine/scoring.ts#1291`) reads inventory/stands later. |
| Evidence class | source-verified for code paths; committed-artifact for catalog values. |

## Assessment

Identity is unambiguous and resolvable; the agent can see the 55,000 seeds/ac population,
0.65 stand, 1,550 °C-days, 4 °C gate, Mar 25–Apr 30 / Sep 20–Nov 15 windows, 4,800¢/t
cooperative basis and root flag through the public read tools. The one qualification is
provenance: every `sugar_beet.json#provenance` row is `estimate`/`low` (`SB26-08`), and the
cooperative channel is not backed by a `SPECIALTY_PROGRAMME_TERMS` row (`SB26-01`).
