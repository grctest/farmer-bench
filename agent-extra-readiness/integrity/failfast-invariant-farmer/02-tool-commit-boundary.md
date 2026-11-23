# Stage 2 — Tool commit boundary

## Question

Does each mutating tool commit through a path that invokes the hub, and does the agent observe rejection on invalid input?

## Intended contract (docs)

`lat.md/tools.md#Dispatcher sessions` (lines 13–17) says sessions carry mutable context and `invokeTool` enforces validation and idempotency per call. `lat.md/engine-support.md#Effects and commands` (lines 7–11) says `applyEffects` commits auditable effects as data and `executeCommand` plans, validates, and applies actions. `lat.md/invariants.md#Invariant hub` (lines 3–11) states the hub is "the only entry point callers use" for state validation; `lat.md/simulation.md#Phase clock` (line 11) says `invokeToolCore` enforces phase rules at the tool boundary. Together these imply a mutation is committed only after a hub check.

## Observed result (fixed-seed instrumented persona probe)

The hub, capability validator, and one delegated validator were wrapped with counters. After `createRun` (2 hub calls), the following tool calls were made in order on the seed-1 session:

| Tool | Result | Hub calls added |
|---|---|---:|
| `get_observation` | `ok: true`, `OK` | 0 |
| `set_tillage_system` (field F-001, `no_till`) | `ok: true`, `OK` | **0** |
| `record_farm_plan` (revenue/expense/capital/acres) | `ok: true`, `OK` | **0** |
| `buy_livestock` (`cattle`, 2) | rejected, `UNKNOWN_SPECIES` | 0 |
| `hire_worker` (`general`) | rejected, `VALIDATION_ERROR` | 1 (incidental handler path) |
| `buy_machine` (`tractor`) | rejected, `UNKNOWN_EQUIPMENT` | 0 |
| `set_automation` (`irrigation_timer`, F-001) | `ok: true`, `OK` | **0** |
| `get_observation` again | `ok: true`, `OK` | 0 |

`hubTotalAfterToolCommits: 3` — only one increment across all seven post-creation calls, and none on the four successful state mutations.

## Interpretation

`src/farmbench/runner/dispatcher.ts#invokeToolCore:1308` calls `tool.invoke(...)` directly and assigns `result.state` into `nextState` at line 1368 and `session.run` at line 1433. There is **no** `assertStateInvariants` call in that chain (`invokeTool:803` → `invokeToolInternal:851` → `invokeToolCore:881` → `tool.invoke:1308` → `session.run:1433`); grep confirms `dispatcher.ts` contains no hub reference.

The hub is reached at tool commit only when a handler happens to use `src/farmbench/engine/effects.ts#applyEffects:104-115`, which calls `assertStateInvariants(current)` at line 113. Only **6 of 108** tool files do so (`registry/machinery*.ts`, `registry-work-orders.ts`, `registry-work-order-planting.ts`); e.g. the same probe's `repair_machine` call returned `ok: true` and went through that path. The other ~102 tool files mutate state by object spread with no dispatcher-side check. Input validation (`validateToolArgs:1161`, `hasValidArgShape:1148`, phase/bankruptcy/prerequisite guards at 1001–1127) is real, but it is argument and availability validation, not state-invariant validation.

A concrete consequence was probed in stage 7: a state made domain-invalid (`finance.cashCents` off by one from the ledger) was committed by `set_tillage_system` with `ok: true`, code `OK`, and remained invalid after the tool returned.

## What works

- The dispatch layer rejects malformed arguments with a structured envelope (`VALIDATION_ERROR`, `PAYLOAD_TOO_LARGE`, `UNKNOWN_TOOL`, `PHASE_NOT_ALLOWED`, `OWNER_CAPABILITY_BLOCKED`, `BANKRUPT`, `TOOL_NOT_AVAILABLE`), satisfying `lat.md/error-model.md#Tool result codes`.
- The ~6 `applyEffects`-based handlers do funnel through the hub, so the pattern exists and is proven in production.

## Fix

1. In `invokeToolCore`, after computing `nextState` (line 1368) and before `session.run = nextRun` (line 1433), run `assertStateInvariants(nextState)` for successful non-`dry_run` mutations whose state changed; on throw, return a typed rejection instead of applying the state.
2. Add `INVARIANT_VIOLATION` to `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` and map it to `rejected` in `src/farmbench/tools/registry-types.ts#toolStatusForCode`, with the error message as agent-visible data.
3. Extend the hub call in `applyEffects` to remain a defense-in-depth check; do not remove it. Add a regression test that a mutating tool returning an invalid `result.state` is rejected and does not change `session.run.state`.

## Evidence citations

`lat.md/tools.md#Dispatcher sessions:13-17`; `lat.md/invariants.md#Invariant hub:7-11`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:881,1308,1368,1433`; `src/farmbench/engine/effects.ts#applyEffects:104-115`; `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`; seed-1 probe fields `toolCommit.probes`, `hubTotalAfterToolCommits: 3`, `applyEffectsTool.tool: 'repair_machine'`.
