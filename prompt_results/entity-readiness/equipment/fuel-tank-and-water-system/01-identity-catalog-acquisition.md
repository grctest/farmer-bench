# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional** (FS-YARD-CAPACITY; the two assets are distinct and persisted, but the yard capacity authority is not the persisted tank).

## Public tool / action and schema

- `sell_structure` (`src/farmbench/tools/registry/structures.ts#structuresToolEntries`, order 46.6, domain `machinery`, phase `M/A/E`) and `build_structure` (order 46.7, domain `operations`, phase `M/A/E`); provider schema keys `structureId`/`structure_id`, `conditionGain` for repair, generated closed schema via `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`. `sell_structure` echoes eight price-like and two transport keys in `ignoredArgs` (`IGNORED_STRUCTURE_PRICE_ARGS`, `IGNORED_STRUCTURE_TRANSPORT_ARGS`).
- `repair_structure` (`src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`, order 46.5, domain `machinery`, phase `M/A/E`); one entry only.
- Registration/availability: `src/farmbench/tools/registry.ts#TOOL_REGISTRY` builds a name-indexed immutable registry and throws on duplicate names (`TOOL_BY_NAME`, line ~908–917); `#providerVisibleTools` admits non-placeholder, agent-safe entries; `#availableToolsForState` filters by phase, `available`, `prerequisite` and external-labour policy — none of these gates hides `sell_structure`/`repair_structure` from a fresh farm.
- No separate "build a fuel tank / water system" action exists; these utilities are opening fixtures, not buildable products. `build_structure` accepts only `barn`, `machine_shed`, `grain_bin_hopper`, `flower_cooler` (`src/farmbench/tools/registry/structures.ts#structuresToolEntries`), so a second acquisition cannot mint a duplicate utility by tool.

## Handler → engine mutation → persisted state

- `src/farmbench/engine/scenario.ts#STRUCTURES` (lines ~113–153) opens `fuel_tank` (`capacity: 2000`, `capacityUnit: 'L'`, `condition: 80`, `resaleValueCents: 300000`) and `water_system` (`capacity: 1`, `capacityUnit: 'farmstead'`, `condition: 70`, `resaleValueCents: 500000`) as two distinct `StructureState` rows; `buildStartingState` maps them into `state.structures` (line ~785).
- `src/farmbench/engine/state/storage-state.ts#StructureState` is the persisted shape (also carries `fullResaleValueCents?`, `stormDamagePct?`, `floodProtected?`, `constructReady?` via `src/farmbench/engine/infrastructure-assets.ts` extensions). No alias collapses the two into one generic utility.
- Acquisition debit: opening structures are fixtures; `buildStartingState` does not debit cash for them (committed opening state). Replacement builds debit cash once through `src/farmbench/tools/registry/structures.ts#build_structure` → `src/farmbench/engine/infrastructure-assets.ts#buildFixedStructure` / `#buildGrainBinStructure`, but those kinds exclude the two utilities, so a second acquisition cannot mint an unpriced tank/water system.
- Settlement: `sell_structure` calls `structureSaleGrossCents` → `machinery.ts#structureResaleValueAtCondition`, then `auctionSettlement` (3% commission, 15,000¢ transport), books a balanced cash/structures/other-income-or-loss posting and removes the structure (`src/farmbench/tools/registry/structures.ts#sell_structure`).

## Scheduler / Night caller

`src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` runs every 30th day in the Night finance composition (`src/farmbench/engine/finance-system.ts#createFinanceSystem`), applying `machinery.ts#applyStructureConditionWrite` to every structure; both utilities age identically and recompute resale from one basis.

## Observation / alert / ledger / NAV

- `src/farmbench/engine/observe.ts#buildObservation` publishes `fuel.yardDieselL`, `fuel.yardCapacityL` (constant, see finding), `fuel.quoteCentsPerL`, reserve, tiers and `enablingTool: 'refuel'`; the water system is observed only through herd-state notices.
- `src/farmbench/engine/scoring.ts#structureNavBasisCents` / `#structureWriteDownCents` count both structures in the `structures` NAV bucket at their book basis (FS-OPEN-NAV).
- `src/farmbench/engine/ledger.ts#postLedgerEntry` enforces balanced debits/credits and a monotonic `POST-` id.

## Exact source symbol

`src/farmbench/engine/scenario.ts#STRUCTURES` · `src/farmbench/engine/state/storage-state.ts#StructureState` · `src/farmbench/tools/registry/structures.ts#structuresToolEntries` · `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L` · `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`#availableToolsForState`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Two distinct persisted structures with the stated capacity/condition/resale | source-verified | `scenario.ts#STRUCTURES` lines 139–153 | Pass |
| StructureState persists capacity/condition/resale/damage seams | source-verified | `storage-state.ts#StructureState`, `infrastructure-assets.ts` | Pass |
| Exactly one registry entry per sell/repair tool; provider-visible | source-verified | `registry.ts#TOOL_BY_NAME`/`#providerVisibleTools` | Pass |
| build_structure cannot mint a duplicate utility | source-verified | `structures.ts#structuresToolEntries` closed `structureKind` | Pass |
| Yard capacity comes from the persisted tank | source-verified | `machinery.ts#YARD_TANK_CAPACITY_L`, `machinery-logistics.ts#orderYardFuel` | **Fail — FS-YARD-CAPACITY** |
| Opening NAV anchors equal realisable cash | source-verified arithmetic | `scoring.ts#structureNavBasisCents` vs `structures.ts#sell_structure` | **Fail — FS-OPEN-NAV** |

Back to the [pack index](README.md).
