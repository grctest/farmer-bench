# Stage 4 — Dispatcher block

## Question

Where is `isTerminatedCallBlocked` actually applied, and are non-reflect, non-`get_` calls blocked on *every* post-termination call — and are the two advertised exceptions actually usable?

## Intended contract (docs)

`lat.md/runner-internals.md#Guards, limits, and validation:23` says `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` blocks post-bankruptcy calls. `src/farmbench/runner/invoke-guards.ts:10-18` documents the precedence table for direct and dispatcher paths and states "terminated runs block every call except `reflect` and `get_*` reads." `lat.md/tools.md#Dispatcher sessions` says `invokeTool` enforces round budgets, bankruptcy gates, validation and idempotency per call.

## Live-caller chain

`src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked:27-28` has exactly one production caller:

`src/farmbench/runner/dispatcher.ts#invokeToolCore:1086`
  ← `src/farmbench/runner/dispatcher.ts#invokeTool` / `#invokeToolInternal`
  ← `src/farmbench/runner/dispatcher.ts#invokeBatch:1519`
  ← `src/farmbench/runner/scripted.ts#invokeDirectTool:805-817` (via `invokeToolCore`)
  ← `src/farmbench/tools/registry/*` handlers (model, scripted and human-play callers all converge on the dispatcher).

Because the direct path delegates to `invokeToolCore`, the "shared predicate" claim in `invoke-guards.ts:16-17` is true. The guard fires after UNKNOWN_TOOL/prerequisite/idempotency but before availability, phase, validation and handlers (`dispatcher.ts:1064-1094`), so a bankrupt call is rejected even when the tool is phase-locked or absent — except that an unknown tool name still returns `UNKNOWN_TOOL` first (probe2: `buy_input`, `sleep` are not registered names).

## What works

- `isTerminatedCallBlocked(name)` returns `false` only for `reflect` and names starting with `get_` (unit-tested at `tests/unit/runner/invoke-guards.test.ts:8-15`; 6 tests pass with `nav-basis.test.ts`).
- A seed-1 probe swept all 127 registered `get_*` tools with a fresh bankrupt session each; `mutatingGetters: []` — none returned a changed `stateHash`. So the `get_*` exception does not open a settlement seam.
- All nine non-read tools tested in stage 3 returned `BANKRUPT` for all four reasons, with no state mutation.

## What is broken or missing for an AI agent

- **The exceptions are unreachable from the advertised tool surface.** `src/farmbench/runner/dispatcher.ts#availableTools:1453-1456` returns `[]` whenever `isBankrupt`. That flows into the provider text prompt (`src/farmbench/providers/prompt.ts:167`, `:285`), the native tool schemas (`#providerToolsForSession:470-475`) and every tool envelope (`dispatcher.ts#envelope:616`). Probe4: `availableTools: []`, `providerToolCount: 0`, while `get_observation` and `get_lender_status` still return `OK` when invoked directly. An agent following the advertised surface cannot use the reads the guard deliberately preserves.
- **`reflect` cannot actually close out a bankrupt run.** The probe set the clock to evening (the phase in which the agent would reflect) and `reflect` returned `PHASE_NOT_ALLOWED`: its tool phase is `R` (`src/farmbench/tools/registry/clock.ts:128`) and `session.reflectionPhase` is false because `endPhase` freezes on bankruptcy (`facade.ts:274-277`). The documented "reflect stays callable so a run can close out" is therefore only a predicate-level exception, not a working path.
- **Guard precedence is observable but not documented to the agent.** An unknown tool name after bankruptcy returns `UNKNOWN_TOOL`, not `BANKRUPT` (probe2: `buy_input`, `sleep`), contradicting a naive reading of "every call is blocked after bankruptcy."

## Fix

1. In `src/farmbench/runner/dispatcher.ts#availableTools:1453-1456`, return the read-only and `reflect` tools on a bankrupt session (filter `findTool(name)?.readOnly === true || name.startsWith('get_') || name === 'reflect'`) instead of `[]`, so prompt and envelope match the guard.
2. Either make `reflect` reachable on a bankrupt session (allow the reflection phase to open once when `isBankrupt`) or correct the comment in `invoke-guards.ts:16-17` and `lat.md/runner-internals.md#Guards, limits, and validation` to say only `get_*` reads survive.
3. Add a regression test asserting that every registered tool except the documented exceptions returns `BANKRUPT` for each of the four reasons, and that the advertised list contains exactly the exceptions.

## Evidence citations

`src/farmbench/runner/invoke-guards.ts:10-28`; `src/farmbench/runner/dispatcher.ts:1085-1094`, `#availableTools:1453-1456`, `#envelope:616`; `src/farmbench/runner/scripted.ts:805-817`; `src/farmbench/tools/registry/clock.ts:128`; `src/farmbench/providers/prompt.ts:167`, `:285`, `:470-475`; probes probe2.json:19-101, probe4.json:5-33.
