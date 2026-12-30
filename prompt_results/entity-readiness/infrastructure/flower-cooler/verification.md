# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No dispatcher probe, `bun test`, or model provider run was executed (the prompt forbids running them in this pass). All evidence classes below are `source-verified` or `committed-artifact`.

## Method

1. Re-derived the flower-cooler loop from `src/` starting at `TOOL_REGISTRY`; followed `availableToolsForState`, handler, engine mutation, Night caller, observation, ledger, scoring and invariants.
2. Counted identifier occurrences across `src/` to prove a symbol is not declaration-only (zero-caller helper = dead loop).
3. Cross-checked the existing committed unit suite (`tests/flower-cooler.test.ts`, `tests/unit/engine/cooler-build-placement.test.ts`) as `committed-artifact` evidence only; it is not proof that today's source behaves identically.
4. Checked every `lat.md` reference named by the prompt resolves.

## Anchor table

| Anchor | File | Exported | Occurrences in `src/farmbench` | Evidence |
|---|---|---|---|---|
| `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | present | yes | 8 | source-verified |
| `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` | present | yes | 29 | source-verified |
| `scenario.ts#flowerCoolerStructureTemplate` (re-export) | present | yes | 3 | source-verified |
| `infrastructure-assets.ts#flowerCoolingGate` | present | yes | 13 | source-verified |
| `infrastructure-assets.ts#flowerLotCoolingGate` | present | yes | 9 | source-verified |
| `infrastructure-assets.ts#flowerCoolerCapacityGate` | present | yes | 5 | source-verified |
| `infrastructure-assets.ts#flowerCoolerLoadBunches` | present | yes | 6 | source-verified |
| `infrastructure-assets.ts#flowerCoolerStructures` | present | yes | 8 | source-verified |
| `infrastructure-assets.ts#flowerCoolerSpoilageFactor` | present | yes | 8 | source-verified |
| `infrastructure-assets.ts#failedStorageSpoilageFactor` | present | yes | 11 | source-verified |
| `infrastructure-assets.ts#failedInfrastructureKinds` | present | yes | 5 | source-verified |
| `infrastructure-assets.ts#infrastructureBlocksField` | present | yes | 7 | source-verified |
| `infrastructure-assets.ts#inspectInfrastructureAsset` | present | yes | 3 | source-verified |
| `infrastructure-assets.ts#repairInfrastructureAsset` | present | yes | 4 | source-verified |
| `infrastructure-assets.ts#clearLinkedStorageFailure` | present | yes | 3 | source-verified |
| `infrastructure-assets.ts#applyStructureWeatherDamage` | present | yes | 4 | source-verified |
| `infrastructure-assets.ts#applyFloodAssetExposure` | present | yes | 4 | source-verified |
| `infrastructure-assets.ts#advanceInfrastructureNight` | present | yes | 3 | source-verified |
| `infrastructure-assets.ts#postFlowerCoolerOperatingCost` | present | yes | 3 | source-verified |
| `infrastructure-assets.ts#flowerCoolerOperatingCostCents` | present | yes | 2 | source-verified |
| `infrastructure-assets.ts#assertInfrastructureState` | present | yes | 3 | source-verified |
| `infrastructure-service.ts#infrastructureDueDay` | present | yes | 7 | source-verified |
| `state/storage-state.ts#StructureState` | present | yes | 45 | source-verified |
| `storage-logistics.ts#storageCapacityAvailable` | present | yes | 18 | source-verified |
| `drying.ts#binEntryAllowed` | present | yes | 11 | source-verified |
| `crop-quality.ts#advanceStoredCropQuality` | present | yes | 5 | source-verified |
| `market-sale-paths.ts#settledLotPriceCents` | present | yes | 32 | source-verified |
| `market-sale-paths.ts#GRADE_DISCOUNTS` | present | yes | 34 | source-verified |
| `state/invariants.ts#assertStateInvariants` | present | yes | 29 | source-verified |
| `tools/registry.ts#availableToolsForState` | present | yes | 3 | source-verified |
| `engine/observe.ts#buildObservation` | present | yes | 17 | source-verified |
| `engine/ledger.ts#postLedgerEntry` | present | yes | 517 | source-verified |
| `engine/scoring.ts#computeNav` | present | yes | 42 | source-verified |
| `engine/scoring.ts#computeDetailedNav` | present | yes | 6 | source-verified |
| `engine/machinery.ts#resaleValueAtCondition` | present | yes | 9 | source-verified |

Zero-caller anchors: none. Every helper named by the prompt has at least one live caller in `src/farmbench`.

## Live callers confirmed

| Helper | Live caller(s) |
|---|---|
| `flowerCoolingGate` | `harvest` completion (`crop-completion.ts`), zoned harvest (`crop-zone-commit.ts`), `holdFlowers`, `settleFloristDemand` |
| `flowerLotCoolingGate` | `sell_direct` (`market-channels.ts:839`), `settleFloristDemand`, `settle_specialty_contract` (`markets-specialty.ts:1026`) |
| `flowerCoolerCapacityGate` | `holdFlowers` (`storage.ts:1916`), `flowerCoolerAlerts` (`observe-alerts.ts:3032`) |
| `advanceStoredCropQuality` | `agronomy.ts:2401` (Night phase) |
| `postFlowerCoolerOperatingCost` | `market-system.ts:572` (Night phase) |
| `advanceInfrastructureNight` | `automation.ts:574` (Night pass) |
| `applyStructureWeatherDamage` | `events.ts:1189` |
| `applyFloodAssetExposure` | `events.ts:1217` |
| `inspectInfrastructureAsset` | `tools/registry/infrastructure.ts:296` |
| `repairInfrastructureAsset` | `tools/registry/infrastructure.ts:423` |
| `clearLinkedStorageFailure` | `machinery-repair.ts:639` (full-condition structure repair) |
| `assertInfrastructureState` | `state/invariants.ts:226` |

## lat.md references

All named docs resolve: `flowers.md`, `state-seams.md`, `state-model.md`, `crop-operations.md`, `crops.md`, `weather.md`, `scheduler.md`, `machinery-labor.md`, `finance.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `lat.md`, `enterprise-economics.md`, `marketing-channels.md`.

## Coverage gaps in evidence

- No `runtime-probed` evidence: the fixed-seed public-dispatcher path (seed 3, `realism_v1`, `standard` opening, 365 days) was not executed, so success of the dispatcher route and any economic claim remain unproven.
- The committed test suite covers build, hold refusal, decay, operating cost, flood factor, outlet gating and NAV double count, but not `COOLER_FULL`, partial acceptance, or an unheld lot's decay with a recoverable cooler.
