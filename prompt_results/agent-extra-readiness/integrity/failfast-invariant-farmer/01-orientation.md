# Stage 1 — Orientation

## Question

Before any mutation, does the agent see the state and the enabling tools that the fail-fast invariant hub is supposed to protect?

## Intended contract (docs)

`lat.md/invariants.md#Invariant hub` (lines 7–11) names `src/farmbench/engine/state/invariants.ts#assertStateInvariants` as "the only entry point callers use" and states that invariants run on every validated tick and every persisted read. `lat.md/state-model.md#Canonical envelopes` (lines 13–17) says state, scores, and evidence serialize through typed canonical envelopes. `lat.md/tools.md#Observations` (lines 19–25) promises a compact view with `opportunities`, `deadlines`, `workOrders`, `pendingInputs`, `cashFlow`, and `readiness`. `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) says generated fallback schemas expose real handler arguments so a native tool-caller can act.

## What works

- `createRun({seed:'1'})` produces a state that passes the hub twice — once in `src/farmbench/engine/scenario.ts#buildStartingState:460` and once in `src/farmbench/engine/facade.ts#createRun:154`; the instrumented counter recorded `hubAfterCreateRun: 2`.
- `get_observation` is live and reachable through the public dispatcher: `invokeTool(session, 'get_observation', {})` returned `ok: true`, code `OK`. The direct `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667`) exposes 31 keys; the live registry has 408 tools, including the `get_observation`, `get_action_capacity`, and `get_profit_levers` reads an agent needs to plan.
- Enabling-tool information is present: fallback schemas are live through `src/farmbench/tools/registry.ts:11`, and the seed-1 probe showed `fallbackArgKeysFor('set_tillage_system')` and `fallbackArgKeysFor('record_farm_plan')` include `fieldId`, `acres`, `plannedRevenueCents`, `plannedExpenseCents`, `capitalIntentCents`, etc.

## What is broken or missing for an AI agent

- **No invariant/hub visibility in the observation.** The 31 `Observation` keys contain none matching `invariant|validat|hub|assert|integrit` (`observationMentionsInvariant: []`). An agent cannot tell that a gate exists, when it last ran, or whether its last commit was checked.
- **No gate tool and no gate command.** Of 408 registered tools, 0 names match the same pattern (`toolsMentioningInvariant: []`). `farmbench --help` lists `verify-run` and `verify-bundle` as operator commands only; there is no `get_invariant_status`, `validate_state`, or equivalent read tool in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- **The contract is source-only.** The only way to discover the hub is to read `invariants.ts` or the lat.md graph. `lat.md/invariants.md#Invariant hub` describes a guarantee that is invisible on the agent's tool surface.

## Fix

1. Add a read-only `get_invariant_status` tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` that returns the hub name, the phase/tick of the last hub invocation, the last rejection reason (if any), and a dry `assertStateInvariants` result on the current state.
2. Add a compact `integrity` view to `src/farmbench/engine/observe.ts#buildObservation` carrying the same fields so a text-only provider sees it without a separate call.
3. Publish a CLI command (`farmbench check-invariants <dir>`) that reuses the same helper as `src/farmbench/cli/commands/verify-run.ts:28`, so operator and agent surfaces agree.

## Evidence citations

`lat.md/invariants.md#Invariant hub:7-11`; `lat.md/state-model.md#Canonical envelopes:13-17`; `lat.md/tools.md#Observations:19-25`; `lat.md/tool-domains.md#Schema fallbacks:31-35`; `src/farmbench/engine/scenario.ts#buildStartingState:460`; `src/farmbench/engine/facade.ts#createRun:154`; `src/farmbench/engine/observe.ts#buildObservation:667`; seed-1 probe fields `observationKeyCount: 31`, `observationMentionsInvariant: []`, `getObservationOk: true`, `toolCount: 408`, `toolsMentioningInvariant: []`.
