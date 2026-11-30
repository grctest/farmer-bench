# Gate 04 — Propagating (ornamental sunflower cut stems (`sunflower_flowers`))

Gate 4 passes only when failure reaches hives, rotation neighbours, shared cooler capacity, cutting crew, florist headroom, and other held lots through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Neglect couples to hives, cooler, crew, and florist headroom | src/farmbench/engine/bees.ts |
| Registration/availability predicate | Same public tools; spread needs no new registration | src/farmbench/tools/registry.ts#availableToolsForState |
| Handler | Bee, storage, and demand handlers carry the coupling | src/farmbench/engine/flower-enterprise.ts#settleFloristDemand |
| Engine mutation | Pollination effect (`fs25_boosted`), rotation pressure, cooler contention, demand headroom consumption; Shared sclerotinia group with oilseed sunflower and dry bean | src/farmbench/engine/crop-quality.ts#rotationPathogenPressure; src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS |
| Scheduler/Night caller | Nightly decay and demand sequencing propagate across lots | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality |
| Persisted state | Cooler occupancy, other held lots, florist settlements, predecessor history | src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC |
| Observation/alert | Cooler-full and demand-capacity signals name the contended resource | src/farmbench/engine/infrastructure-assets.ts#COOLER_FULL_CODE; src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation |
| Recovery action | Second cooler or culled-lot disposal relieves contention at cost | src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC |
| Buyer/disposal gate | One demand cap shared across lots of the same crop and year | src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches |
| Ledger/NAV settlement | Shared costs post once per action, not per affected lot | src/farmbench/engine/ledger.ts#postLedgerEntry |

Verdict: Partially functional

Evidence class: source-verified
