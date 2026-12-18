# Stage 4 — Dispatcher execution

**Question:** does the canonical call reach `invokeTool` and mutate real farm state?

## Documented intent

- `lat.md/tools.md#Dispatcher sessions` (lines 19–23): `invokeTool` enforces budgets, bankruptcy, validation, idempotency and transcript recording; `invokeBatch` runs calls in order; `invokeToolCore` applies a fixed guard order before any handler runs. A handler returns a replacement `FarmState` that the dispatcher commits.
- `lat.md/runner-internals.md#Guards, limits, and validation` (lines 23–29): single guard order `ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`, shared by direct and dispatcher entry points via `invokeToolCore`.

## Source trace (source-verified)

- `src/farmbench/providers/session.ts#runProviderDay` line 1191: `invokeBatch(session, canonicalCalls)` — only post-translation calls enter dispatch.
- `src/farmbench/runner/dispatcher.ts#invokeBatch` (lines 1766–1855): validates `end_phase`/`end_day` placement and exam isolation, snapshots mutable state, then for each call `await invokeToolInternal(session, call.name, call.args, call.callId, false)` (lines 1812–1822). Mutating calls apply in order; a rejection does not discard others' effects.
- `src/farmbench/runner/dispatcher.ts#invokeTool` (lines 944–966) and `#invokeToolInternal` (973–994): idempotency key + stateHash witness; delegates to `invokeToolDispatch`.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` (lines 1084–...): guard chain; `findTool(name)` at line 1146 resolves the **canonical** registry name. If no tool (or non-agent-admitted), it returns `UNKNOWN_TOOL` with a 3-strike `LIMIT_REACHED` lock (lines 1149–1176). Phase gating at 1178; then validation, bankruptcy, handler invocation and state commit.
- Handler contract (`lat.md/tool-plumbing.md` lines 5–7): `ToolDefinition.invoke(state, args, context) → { state, code, data }`; the dispatcher commits the replacement state.

## What works

- The canonical name produced by `translatePerturbedCall` is exactly what `findTool` looks up, so a correctly translated call reaches the live handler and mutates real farm state (cash, inventory, work orders, NAV).
- There is **no silent wrong-tool path**: a suffixed name that failed translation would resolve no tool and be rejected (`UNKNOWN_TOOL`), not applied to a different handler. The suspected seam is therefore not reachable from the translation code.
- `invokeDirectTool` also delegates to `invokeToolCore`, so human-play and provider runs share one guard chain (`lat.md/runner-internals.md`, line 5).
- Reads are projected, not mutated: `observationWithSessionContext` (`src/farmbench/runner/dispatcher-transcript.ts:63–98`) applies observability only; no perturbation touches the resulting state.

## What is broken or missing

- No runtime probe was run (operator constraint), so "mutates real state" is a static conclusion from the call chain above, not an executed observation.
- The guard order makes the *absence* of a mutation visible: a mistranslated name yields `UNKNOWN_TOOL` after 3 identical calls (`LIMIT_REACHED`), which a verifier would need to compare across profiles — see [06-verifier.md](06-verifier.md). Today no gate compares those codes/roots across profiles.

## Fix

- No dispatcher change is required for the `_v2` lens. The actionable fix is at the evidence layer: record the canonical call name/arg hashes and resulting `stateHash` per profile so a verifier can assert they match. See F1/F8.
