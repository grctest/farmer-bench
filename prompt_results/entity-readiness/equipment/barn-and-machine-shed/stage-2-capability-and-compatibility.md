# Stage 2 — Capability and compatibility

**Verdict: Partially functional.** The barn is a real NAV/condition asset and the machine shed exists as a distinct structure, but neither advertised capability is attached to it: barn square footage never gates livestock stocking, the 20-head failure loss is wired to a *different* infrastructure asset that the opening barn never becomes, and no code path connects lay-up, cover or cold protection to `machine_shed`.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Structure tools registered once; see stage 1. |
| Reachable | Partial | Lay-up is reachable via `lay_up_machine`; shed is reachable only as a read/sell/protect target. |
| Executed | Pass | Dispatcher routes to real handlers. |
| Effective | Fail | `FAILED_BARN_CAPACITY_LOSS_HEAD` is consumed only via `failedInfrastructureCount(state,'barn')`; `machine_shed` has no consumer. |
| Observable + recoverable | Partial | `get_structure_status` shows role-neutral condition/capacity; no tool reports "this is animal housing" vs "covered storage". |
| Settled + durable | Pass (asset) | Both persist in `state.structures` and NAV. |
| Repeatable + economical | Fail | No shed-dependent protection loop and no barn capacity consequence to repeat. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Barn capacity gates livestock stocking | source-verified | `tools/registry/housing.ts#invokeMoveHerd` :258-293; `engine/housing.ts#checkHousingCapacity` | **Fail** — gate uses `state.housings[].capacityHead` (caller-set via `create_housing`), not the barn's 2000 sq_ft |
| `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` is a live consequence | source-verified | `engine/infrastructure-assets.ts` :300; `tools/registry/housing.ts` :265-271 | Live in code but reads `failedInfrastructureCount(state,'barn')` from `extendedSystems.infrastructure.assets`, not `state.structures` |
| Opening barn can become a failed infrastructure asset | source-verified | `engine/scenario.ts` :60-76, :481-532; `engine/infrastructure-assets.ts#addInfrastructureAsset` :133-172 | **Fail** — opening state has no `extendedSystems.infrastructure`; structure damage writes `condition`/`fullResaleValueCents`, never `failed` |
| Machine shed accepts implements for lay-up | source-verified | `tools/registry/machinery-logistics.ts#layUpToolEntry` :704-810; `engine/machinery-system.ts#applyMachineLayUp` :990-1057 | **Fail** — `laidUp` has no structure id; no catalog implement id, no shed capacity check |
| Machine under cover weathers differently from one outside | source-verified | `engine/machinery-system.ts#applyMachineColdExposure` :1064-1114; `engine/infrastructure-assets.ts#applyFloodAssetExposure` :479-494 | Partial — cold soak is suppressed for `laidUp` regardless of shed; flood cover uses `floodSafe`, not shed |
| Overstock / unknown implement rejected | source-verified | `tools/registry/housing.ts` :278-292 (HOUSING_FULL); `catalog/equipment.ts#parseEquipmentCatalog` :164; `layUpToolEntry` :727-733 (UNKNOWN_MACHINE) | Partial — housing cap is caller-supplied; lay-up validates machine id but no implement/shed mapping |
| Each structure's role observable in status tools | source-verified | `tools/registry/infrastructure.ts#get_structure_status` :228-245; `engine/observe-views.ts#projectInfrastructureView` :1217-1221 | Fail — no role field; `capacityUnit: 'sq_ft'` is the only hint |
| `machine_shed` referenced anywhere else in source | source-verified | whole-tree search: only `engine/scenario.ts:70` | Confirmed dead id |

## Full trace

- **Public tool/action + exact schema.** `move_herd` / `create_housing` (`tools/registry/housing.ts`, generated schemas include `housingId`, `capacityHead`, `herdId`); `lay_up_machine` (`tools/registry/machinery-logistics.ts:708`, hand-written closed schema `{ machineId }` at :714-720, action `lay_up_machine`, domain `machinery`, phase `M/A/E`); `get_structure_status` (phase `*`).
- **Registration/availability predicate.** Same registry path as stage 1; `housingToolEntries` spread at `tools/registry.ts:144`, `layUpToolEntry` spread at `tools/registry/machinery.ts:1507`. `LIVESTOCK_ONLY_TOOLS` in `tools/registry.ts:485-495` does not include housing tools, so moves are visible without a herd; `move_herd` fails on unknown herd at runtime.
- **Handler.** `invokeMoveHerd` `tools/registry/housing.ts:223-320`; `invokeCreateHousing` `:125-207`; `lay_up_machine` handler `tools/registry/machinery-logistics.ts:721-800`.
- **Engine mutation.** `applyMachineLayUp` (`engine/machinery-system.ts:990-1057`) charges `MACHINE_LAY_UP_COST_CENTS = 8_500` (`:968`) and stamps `laidUp`, `layUpYearIndex`, `layUpDay` on `MachineState`; no structure mutated. `move_herd` rewrites `herd.housingId`/`shelterKind` (`:299-310`).
- **Scheduler/Night caller.** `applyMachineLayUp` is called from the machinery night pass; `applyMachineColdExposure` (`engine/machinery-system.ts:1064`) suppresses condition loss for `laidUp` machines. `advanceInfrastructureNight` (`engine/infrastructure-assets.ts:641-725`) can fail infrastructure 'barn' assets at night but is not wired to `state.structures`.
- **Persisted state + invariants.** `MachineState.laidUp/layUpYearIndex/layUpDay/layUpRequested` (`engine/state/land-state.ts:75-80`, `engine/machinery.ts:50`); `StructureState` (`engine/state/storage-state.ts:9-24`). `assertStateInvariants` checks housing/paddock bounds and storage assignments, but nothing couples `laidUp` to a shed or a herd to a structure.
- **Observation/alert.** `get_structure_status` lists capacity/capacityUnit but no role; `projectInfrastructureView` reports `laidUp` per machine (`engine/observe-views.ts:1208-1216`) and `floodProtected` counts (`:1103-1109`); `observe-alerts.ts:937` emits `lay_up_machine` as an enabling tool for cold exposure.
- **Ledger/NAV settlement.** Lay-up posts a single `repairs`/`cash` entry (`tools/registry/machinery-logistics.ts:751-767`) and again defensively skipped by the night pass when already laid up; barn/shed NAV is `structureNavBasisCents` net of `structureWriteDownCents` (`engine/scoring.ts:259-281`, `:465-468`).
- **Exact source symbols.** `engine/infrastructure-assets.ts#FAILED_BARN_CAPACITY_LOSS_HEAD:300`, `tools/registry/housing.ts#invokeMoveHerd:223`, `tools/registry/machinery-logistics.ts#layUpToolEntry:705`, `engine/machinery-system.ts#applyMachineLayUp:990`, `#applyMachineColdExposure:1064`, `engine/scheduler/capacity.ts#capacityResourcesForState:80`.
- **Evidence class.** source-verified throughout; no runtime probe.

## Findings

- **BMS-01 (Critical)** — opening barn failure never removes 20 head of housing; sq_ft is not a stocking gate.
- **BMS-03 (High)** — `machine_shed` is a dead asset; lay-up has no shed/cover/capacity/condition linkage.
- **BMS-05 (High)** — laid-up machines remain field-available and keep wearing/breaking; no draw-out tool.
