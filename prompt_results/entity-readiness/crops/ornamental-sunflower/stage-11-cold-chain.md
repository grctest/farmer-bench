# Stage 11 — Cold chain: ideal conditions, decay by condition, decay-to-price (`sunflower_flowers`)

## Stage question
Is there a bunch-denominated cooler with holding temperature/RH, a nightly decay clock driven by persisted condition, a hard cooling gate right after cutting, and does decay flow into price? Are oilseed `siloHeatingRisk` and 8–10% seed-moisture rules explicitly not applied to stems?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `build_structure`, `manage_storage hold_flowers` |
| Reachable | Pass | source-verified | build then hold |
| Executed | Pass | source-verified | Night decay |
| Effective | Pass | source-verified | grade→price |
| Observable & recoverable | Pass | source-verified | cooler readout |
| Settled & durable | Pass | source-verified | decay ordinal persists |
| Repeatable & economical | Partial | source-verified | capacity link gap |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Cooler spec (2,400 bunches, 3.5 C, 92.5% RH) | `src/farmbench/engine/infrastructure-assets.ts:344-362` | source-verified | true |
| Cooling gate (serviceability) | `infrastructure-assets.ts:409-468` | source-verified | true |
| Capacity gate in bunches | `infrastructure-assets.ts:470-...`; `storage.ts:1325-1331` | source-verified | true |
| Harvest hard gate queues without cooler | `src/farmbench/engine/crop-completion.ts:1445-1478` | source-verified | true |
| Harvest does not check capacity or stamp `storageStructureId` | `crop-completion.ts:1479-1550` | source-verified | gap |
| Night decay reads stamped cooler | `src/farmbench/engine/crop-quality.ts:1253-1290` | source-verified | true |
| Decay is a Night caller | `src/farmbench/engine/agronomy.ts:2139-2144` | source-verified | true |
| Vase-life decay model | `src/farmbench/engine/flower-quality.ts:145-209` | source-verified | true |
| Decay downgrades grade/value | `crop-quality.ts:1291-1319` | source-verified | true |
| Price consumes persisted grade | `flower-quality.ts:240-255`; `flower-enterprise.ts:313-366` | source-verified | true |
| Oilseed silo heating / seed moisture not applied | `crop-quality.ts:1227-1232` branches ornamental before grain moisture logic | source-verified | true |
| Post-harvest cooler failure downgrades lot | only if `storageStructureId` stamped (absent at harvest) → `flowerLotHoldingFailed` false (`infrastructure-assets.ts:532-556`) | source-verified | gap |

## End-to-end trace
`build_structure` → cooler+asset. `harvest_field` → serviceability gate → lot with copied holding temp, no structure id. `hold_flowers` → capacity gate → stamps structure id. Night → `advanceStoredCropQuality` → `advanceFlowerQuality` → grade → price.

## Source-verified specifics
- The oilseed self-heating and 8–10% seed-moisture rules are explicitly bypassed for ornamental handling class.
- Decay reaches price through the persisted grade.

## Gaps
- **OS-COOL-01 (Medium, == OS-01 in prompt notes):** harvest gate is serviceability-only and does not link the lot to the cooler; a full cooler is bypassed and a later cooler failure is invisible. Fix: capacity-gate and stamp `storageStructureId` in `applyFlowerHarvestCompletion`, or require `hold_flowers` before settlement.
