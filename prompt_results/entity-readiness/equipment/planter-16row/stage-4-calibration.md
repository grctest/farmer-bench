# Stage 4 — Settings and calibration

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

- `CALIBRATION_KINDS` includes `planter`; interval 365 days and 1 worker-hour (`src/farmbench/engine/calibration.ts:45-58,67,85`); `calibrate_equipment` requires a kind and stamps the ordinal (`src/farmbench/tools/registry/machinery-logistics.ts:107-302`).
- Overdue state is real and consumed twice: `PLANTER_UNCALIBRATED` notice in `applyCalibrationConsequences` (`src/farmbench/engine/machinery-system.ts:1023-1035`) and a 12% population error plus squared uneven-emergence penalty in the persisted stand (`src/farmbench/engine/crop-completion.ts:834-855`, `src/farmbench/engine/calibration.ts:333-335,203-208`).
- A machine with no `calibrationDays.planter` stamp is treated as never calibrated and therefore overdue from day 0 (`src/farmbench/engine/calibration.ts:302-330`); only the dealer `calibration_kit` (`src/farmbench/tools/registry/machinery.ts:326-342`) or an explicit `calibrate_equipment` call clears the debt. Freshly bought and uncalibrated is not the same as freshly calibrated (finding P-01).
- Laid-up or freezing-day calibration is refused without writing hours or stamps (`src/farmbench/tools/registry/machinery-logistics.ts:162-201`).

## Linked findings

See `findings-and-fixes.md` in this folder for the ranked finding IDs referenced in the notes above.
