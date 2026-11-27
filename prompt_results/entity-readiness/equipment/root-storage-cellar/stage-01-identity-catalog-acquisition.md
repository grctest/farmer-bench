# Stage 1 — Identity, catalog and acquisition

Verdict: **Partially functional.** Two real creation paths exist and post cash through the dispatcher, but the advertised build tool's exported schema cannot express its required arguments, cost is caller-controlled, and the two ID prefixes are competing aliases with an unfunded auto-create path.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `build_root_storage` is registered once, domain `operations`, phase M/A/E | `src/farmbench/tools/registry/operations.ts:381-384` | source-verified |
| It mints `ROOT-STORAGE-${structures.length + 1}` and rejects duplicate ids | `operations.ts:409-414` | source-verified |
| Build debits cash via a balanced ledger entry; no owner-hour debit | `operations.ts:423-446` | source-verified |
| `costCents` is caller-supplied, defaults 1,000,000, accepts 0 | `operations.ts:401-407` | source-verified + committed-artifact (`tests/unit/runner/root-storage-tools.test.ts:62-66`) |
| Second creation path `findOrCreateRootStructure` mints `ROOT-STORE-${length+1}` with `resaleValueCents: 0`, no cash entry | `src/farmbench/tools/registry/storage.ts:84-114`, `1397-1408` | source-verified |
| Both tools are provider-visible (no placeholder flag) | `src/farmbench/tools/registry.ts:520-522` | source-verified |
| Exported schema is closed and omits `capacity`, `capacityUnit`, `structureId` | `src/farmbench/tools/input-schema-fallbacks.ts:422-571,574-590`; `registry.ts:243-256,392-402,586-608` | source-verified |
| Dispatcher validation is open for these tools, so direct `invokeTool` with those keys succeeds | `registry.ts:220-240,406-413`; `src/farmbench/runner/tool-validation.ts:39-71`; `tests/unit/runner/root-storage-tools.test.ts:13-18` | source-verified + committed-artifact |
| Opening `STRUCTURES` has no root cellar | `src/farmbench/engine/scenario.ts:60-104` | source-verified |
| Structure ids are uniqueness-checked by the invariant hub | `src/farmbench/engine/state/invariants.ts:803` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `build_root_storage` (`operations.ts:381`, action `build_root_storage`, domain `operations`, phase `M/A/E`) handler reads `capacityUnit`/`unit` (`:389`), `capacity` (`:397`), `costCents` (`:401`), `structureId`/`id` (`:410`). Its generated `inputSchema` (closed, `additionalProperties:false`) admits `unit`, `costCents`, `id` via `COMMON_TOOL_ARG_KEYS` but **not** `capacity` or `capacityUnit`; `store_root_crop` (`storage.ts:1330`) admits `lotId` but **not** `structureId`.
- **Registration / availability predicate.** `TOOL_REGISTRY` assembly at `registry.ts:380-429`; `availableToolsForState` at `:498-517` applies phase + `available`/`prerequisite` only — neither root tool declares either, so both are always offered in M/A/E. No placeholder/shadow registration; each name appears once.
- **Handler.** `operations.ts:387-451` validates unit ∈ {`cwt`,`t`,`short_ton`}, positive capacity, cash ≥ cost, duplicate id; builds `StructureState` with `condition:100`, `resaleValueCents: costCents`.
- **Engine mutation.** Appends to `state.structures`, posts `structures` debit / `cash` credit, resets `finance.cashCents` from `accountBalanceCents(ledger,'cash')` (`operations.ts:438-447`). Auto-create appends a `ROOT-STORE-n` with `resaleValueCents:0` and no ledger entry (`storage.ts:102-113,1403-1408`).
- **Scheduler / Night caller.** None — build is a synchronous interactive mutation; no work order binds owner hours.
- **Persisted state + invariants.** `StructureState` (`src/farmbench/engine/state/storage-state.ts:9-24`); `assertStateInvariants` runs on every tick (`engine/tick.ts:80,103`) and checks structure-id uniqueness (`invariants.ts:803`).
- **Observation / alert.** `get_structure_status` (`tools/registry/infrastructure.ts:222-247`) reports id, condition, capacity, unit, resale, storm damage, flood protection and `enablingTool:'repair_structure'`. `StorageObservation` (`engine/observe-views.ts:282-330`) lists structures and used/free.
- **Ledger / NAV settlement.** Build posts once. NAV counts structures via `structureNavBasisCents` (`engine/scoring.ts:259-265,465-468`) plus a condition write-down (`scoring.ts:267-281,315-319`).
- **Exact source symbols.** `tools/registry/operations.ts#build_root_storage`; `tools/registry/storage.ts#findOrCreateRootStructure`; `tools/registry/storage.ts#storageToolEntries`; `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`, `#fallbackArgKeysFor`; `runner/dispatcher.ts#invokeTool`; `engine/state/invariants.ts#assertStateInvariants`; `engine/scoring.ts#structureNavBasisCents`.

## Gaps

- **RSC-01 (High):** a schema-conformant provider cannot pass `capacity`/`capacityUnit`; handler then sees `capacity=0` and returns `VALIDATION_ERROR`. Dispatcher-direct calls work (committed test), so this is a provider-surface gap, not a handler defect.
- **RSC-02 (High):** caller picks `costCents`, including 0 → free cellar and a self-chosen NAV basis.
- **RSC-03 (High):** `ROOT-STORAGE-n` and `ROOT-STORE-n` are two prefixes for the same capability; auto-create gives zero resale basis and no cash posting, making later `repair_structure` cost the 1-cent floor (`machinery-repair.ts:340-343`).
