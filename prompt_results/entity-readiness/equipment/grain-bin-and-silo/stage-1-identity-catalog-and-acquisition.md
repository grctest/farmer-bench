# Stage 1 — Identity, catalog and acquisition

**Verdict: Partially functional.** The hopper bin resolves unambiguously as a persisted structure, but there is no buy/build path for it and the `grain_bin`/`silo` infrastructure assets are not seeded at opening and can be registered with no cash debit.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `storageToolEntries` and `infrastructureToolEntries` are each spread once into `TOOL_REGISTRY` (`tools/registry.ts:156`, `:160`); `repairToolEntries` is spread once via `machineryToolEntries` (`tools/registry/machinery.ts:635`). |
| Reachable | Pass (bin) / Fail (acquisition) | Bin is in opening `state.structures`; no `buy_structure`/`build_structure` tool exists. |
| Executed | Pass | Dispatcher validates → normalizes → invokes handler (`runner/dispatcher.ts:1169`, `:1385-1389`). |
| Effective | Partial | Bin identity/capacity are persisted; acquisition cannot debit cash for the bin. |
| Observable + recoverable | Pass | `get_structure_status` (`tools/registry/infrastructure.ts:220-248`), `get_infrastructure_status` (`:204-218`). |
| Settled + durable | Partial | Structure is in state and NAV (`engine/scoring.ts:465-466`); infrastructure assets have no purchase posting. |
| Repeatable + economical | Fail | A sold/rebuilt hopper bin cannot be reacquired through any public tool. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Hopper bin is one persisted structure at 1000 bu, condition 70, 800000¢ | source-verified | `src/farmbench/engine/scenario.ts#STRUCTURES` :60-84; `buildStartingState` :500 | Confirmed |
| `StructureState` carries capacity/condition/resale and prep fields | source-verified | `src/farmbench/engine/state/storage-state.ts#StructureState` :9-24 | Confirmed |
| `grain_bin` and `silo` are distinct infrastructure kinds with due days 160/210 | source-verified | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` :41-54; `#infrastructureDueDay` :103-129 | Confirmed (definitions only) |
| Those assets are present at canonical opening | source-verified | `src/farmbench/engine/scenario.ts` :481-529; `state/opening-scenarios.ts#buildOpeningState` :71-81 | **Not present** — `extendedSystems.infrastructure` is absent |
| `loadGrainHandlingCatalog` resolves the bin/IDs | source-verified | `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` :85-91 | It loads *crop* handling profiles, not structures (prompt path mismatch) |
| A structure can be acquired with a cash debit | source-verified | `src/farmbench/tools/registry/infrastructure.ts#register_infrastructure_asset` :73-116; `engine/infrastructure-assets.ts#addInfrastructureAsset` :133-172 | **No cash posting**; condition/cost/dueDay caller-supplied |
| Duplicate IDs are rejected | source-verified | `engine/infrastructure-assets.ts#addInfrastructureAsset` :148-150; `engine/state/invariants.ts#assertStateInvariants` :803-808 | Confirmed |

## Full trace

- **Public tool/action + exact schema.** `manage_storage` (domain `storage`, phase `M/A/E`, generated closed schema from `tools/input-schema-fallbacks.json` keyed by `manage_storage`: `action`, `structureId`, `lotId`, `baited`, etc.); `store_grain` (domain `storage`, schema keys include `lotId`, `structureId`); `register_infrastructure_asset` (domain `operations`, schema keys `kind`, `assetId`, `conditionPct`, `dueDay`, `repairCostCents`, `fieldId`); `get_structure_status`/`get_infrastructure_status` (phase `*`).
- **Registration/availability predicate.** `TOOL_REGISTRY` built once and sorted (`tools/registry.ts#TOOL_REGISTRY` :380-429); duplicate names throw (`:432-441`); `providerVisibleTools` hides placeholders (`:520-522`); `exportToolSchemas` projects closed input schemas (`:586-645`); `availableToolsForState` applies phase + `available`/`prerequisite` predicates (`:498-517`). Storage tools have no `available` predicate, so they are visible whenever the phase allows.
- **Handler.** `store_grain` handler `tools/registry/storage.ts:1053-1324`; `prepBin` `:225-359`; `register_infrastructure_asset` `tools/registry/infrastructure.ts:82-114`.
- **Engine mutation.** Opening mutation is `buildStartingState` (`engine/scenario.ts:481-532`) copying `STRUCTURES`. `addInfrastructureAsset` appends an asset with `conditionPct`, `dueDay`, `repairCostCents` but no ledger post (`engine/infrastructure-assets.ts:157-171`).
- **Scheduler/Night caller.** Not applicable to acquisition; `advanceInfrastructureNight` (`engine/infrastructure-assets.ts:641-725`) only runs on assets that already exist, via `runNightAutomations` (`engine/automation.ts:318-329`) called at night close (`engine/scheduler/index.ts:1329-1336`).
- **Persisted state + invariants.** `state.structures` (`engine/state/types.ts`), `state.extendedSystems.infrastructure.assets` (`infrastructure-assets.ts:74-80`). `assertStateInvariants` (`engine/state/invariants.ts#assertStateInvariants` :89) checks structure/inventory ID uniqueness (`:803-808`) and `assertInfrastructureState` (`:146`, `infrastructure-assets.ts:540-638`).
- **Observation/alert.** `get_structure_status` reports condition, capacity, resale, storm damage and `enablingTool: 'repair_structure'`; `get_infrastructure_status` reports due day, condition, failed flag. `grainStorageView` (`engine/observe-views.ts:282-330`) exposes structures with `free` capacity and `enablingTool: 'store_grain'`.
- **Ledger/NAV settlement.** `engine/scoring.ts#structureNavBasisCents` :259-265 and `#structureWriteDownCents` :268-281 price the structure into NAV; `sell_structure` (`tools/registry/structures.ts:63-194`) posts cash/structures/other_income or losses. No ledger entry is posted on `register_infrastructure_asset`.

## Findings

- **GB-02 (High)** — no hopper-bin acquisition; free infrastructure registration.
- **GB-09 (Medium)** — `grain_bin`/`silo` assets missing at opening, so due days 160/210 are not observable until the agent registers them.

Historical note: prior `agent-readiness-v6/bin-silo-steward-farmer` scoped bin capital acquisition out; this prompt puts it in scope, so the gap is recorded here rather than inherited.
