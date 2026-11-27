# Stage 1 — Identity, catalog and acquisition

**Scope:** the single `planter_16row` machine (`Planter (16-row)`); all claims below are **source-verified** against current `src/` unless stated otherwise. No dispatcher probe was run, so no runtime success is claimed.

**Stage verdict:** Partially functional — see notes and evidence matrix

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `TOOL_REGISTRY` uniqueness `src/farmbench/tools/registry.ts:578-644`; `providerVisibleTools`/`exportToolSchemas` `:736-861` |
| Reachable | PASS/PARTIAL | `availableToolsForState` `src/farmbench/tools/registry.ts:714-733`; `machineCapabilityVerdict` `src/farmbench/engine/scheduler/machine-capability.ts:100-862`; trafficability `src/farmbench/engine/scheduler/index.ts:824-845` |
| Executed | PASS | `invokeTool` `src/farmbench/runner/dispatcher.ts:832-854`; validation `src/farmbench/runner/tool-validation.ts:39-71`; aliases `src/farmbench/tools/registry-types.ts:325` |
| Effective | PASS/PARTIAL | engine writes at `src/farmbench/engine/machinery-system.ts:217-...`, `src/farmbench/engine/crop-operations.ts:1203-...`, `src/farmbench/engine/crop-completion.ts:700-...` |
| Observable + recoverable | PARTIAL | `buildObservation` `src/farmbench/engine/observe.ts:2280`; `NOTICE_TOOL_BY_CODE` `src/farmbench/engine/observe-alerts.ts:2208-2234` |
| Settled + durable | PASS | `postLedgerEntry` `src/farmbench/engine/ledger.ts:141`; `scoreFarmRun` `src/farmbench/engine/scoring.ts:549-550,968`; `runTick` `src/farmbench/engine/tick.ts:80` |
| Repeatable + economical | NOT VERIFIABLE / PARTIAL | year-scoped stamps in `src/farmbench/engine/machinery-system.ts:1541-1721`; no authorized fixed-seed entity run |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| planter_16row catalog row is unique with published literals | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified | PASS |
| Public tool path reaches handler | `src/farmbench/tools/registry.ts#TOOL_REGISTRY; src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | PASS |
| Engine mutation persists state | `src/farmbench/engine/machinery-system.ts#createMachinerySystem; src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified | PASS/PARTIAL |
| Observation discloses state and next enabling tool | `src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified | PARTIAL |
| Ledger/NAV/invariants close the loop | `src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | PASS |
| Fixed-seed 365-day entity economics | `not run (no authorization)` | runtime-probed: none | NOT VERIFIABLE |

## Full trace (registry → handler → engine → scheduler → observation → ledger → invariants)

1. `TOOL_REGISTRY` — `src/farmbench/tools/registry.ts:578-632`, assembled from ordered entries including `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:690`); name uniqueness asserted at `src/farmbench/tools/registry.ts:635-644`.
2. `providerVisibleTools` (`src/farmbench/tools/registry.ts:736-738`) and `exportToolSchemas` (`:802-861`) emit non-placeholder provider views.
3. `availableToolsForState` (`src/farmbench/tools/registry.ts:714-733`) applies phase and active-domain/prerequisite filters.
4. `invokeTool` (`src/farmbench/runner/dispatcher.ts:832-854`) → `invokeToolCore` (`:915-1210`): unknown-tool, phase, round-budget, external-labour, prerequisite, terminal-state and availability gates before the handler.
5. `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39-71`) compiles the registry schema with shared Ajv; `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts:325`) applies aliases at `src/farmbench/runner/dispatcher.ts:1436`.
6. Handler `tool.invoke` is called at `src/farmbench/runner/dispatcher.ts:1434-1438`; thrown values are classified by `classifyToolError` at `:1440-1455`.
7. Engine mutation: `applyEffects`/`postLedgerEntry` (`src/farmbench/engine/ledger.ts:141`) and `withRecomputedResale` (`src/farmbench/engine/machinery.ts:453-466`).
8. Scheduler/Night: `runTick` (`src/farmbench/engine/tick.ts:80`), `runScheduler` (`src/farmbench/engine/scheduler/index.ts`), `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:217-...`).
9. Observation: `buildObservation` (`src/farmbench/engine/observe.ts:2280`) and `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:2311`, map at `:2208`).
10. Settlement: `scoreFarmRun` (`src/farmbench/engine/scoring.ts:968`) with machinery NAV summed at `:549-550`.
11. Invariants: `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:104`).

## Stage notes

- `planter_16row` appears once in `src/farmbench/catalog/data/equipment.json` with T2, `mount: tractor`, `required_power_hp: 150`, `working_width_m: 12.2`, `acres_per_hour: 9`, the three published prices and `lead_time_days: 21`; `parseEquipmentCatalog` rejects duplicate IDs and orphan implements (`src/farmbench/catalog/equipment.ts:177-210,248-266`).
- `buy_machine` resolves the row once (`src/farmbench/tools/registry/machinery.ts:872-885`), enforces T2 certification via `machineTierAllowedFor` (`src/farmbench/engine/equipment-acquisition.ts:38-50`), debits cash through one `applyEffects` post (`:1284-1302`), and stamps delivery ordinals for the 21-day lead (`:1183-1187,1266-1274`).
- A lease stamps `leaseExpiryYearIndex/leaseExpiryDay` and `leased: true` (`src/farmbench/tools/registry/machinery.ts:1880-1893`), leased NAV is zero (`src/farmbench/engine/machinery.ts:482`), and expired leases are repossessed on Night (`src/farmbench/engine/machinery-system.ts:523`).
- Used purchase arrives at condition 58 / 2,000 h and is immediate (`src/farmbench/tools/registry/machinery.ts:901-910,1192-1194`); its resale basis is the used price (finding S2, source-derived).

## Linked findings

See `findings-and-fixes.md` in this folder for the ranked finding IDs referenced in the notes above.
