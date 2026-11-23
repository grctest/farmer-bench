# Stage 2 — State gating

## Question

Does `availableToolsForState` filter by phase and farm state without hiding the callable info tools?

## Intended contract (docs)

`lat.md/tool-domains.md#Schema fallbacks:35` states `isToolAvailableInPhase` applies phase gating to every entry. `lat.md/tools.md#Tool registry:11` says `availableToolsForState` filters by phase and farm state. `lat.md/tool-catalog.md#Field and animals:17` explains livestock tools are advertised only once a herd exists, through the state availability predicate.

## What works

- `availableToolsForState` (`src/farmbench/tools/registry.ts#availableToolsForState:471-490`) filters `toolsForPhase(phase)` by `tool.available(state)`, `tool.prerequisite`/`hasDomain`, a `hire_contractor` special case, and the `LIVESTOCK_ONLY_TOOLS` set. It is a single choke point.
- The phase index expands `'*'` tools into all five phases (`registry.ts#TOOLS_BY_PHASE:426-442` via `registry-types.ts#isToolAvailableInPhase:118-126`). Both info tools declare `phase:'*'` and no `available`/`prerequisite`, so they survive gating in **every** phase.
- `--seed 1` probe `availableState` includes both tools in morning (390 tools), afternoon (390), evening (392), and night (164). Gating itself does not hide them.

## What is broken or missing for an AI agent

- **Gating is phase-aware but not callability-aware at night.** `availableToolsForState(state, 'night')` returns `scout_field_visit` (a cash-spending mutation) even though the dispatcher's night guard will reject every non-read-only mutation. The filter does not model "interactive vs non-interactive" phases, so state gating and dispatcher permission disagree. The state-gating layer is the correct place to make discovery and callability consistent (see Stage 5 / F2).
- **No `available` predicate exists for the info tools.** There is no state-based reason to hide them, but equally no state-aware advertisement: on a bankrupt run `availableTools()` returns `[]` for *all* tools including the read-only `get_info_network`, so a terminal run loses the very tool that could explain its state. This is an `isBankrupt` short-circuit in `dispatcher.ts#availableTools:1453-1456`, not a defect in `availableToolsForState` itself.

## Fix

1. In `availableToolsForState`, when `phase === 'night'`, exclude non-read-only, non-`get_` tools (use `tool.readOnly === true || tool.name.startsWith('get_')`, mirroring `rejectedToolEnvelope` in `dispatcher.ts`). That makes gating match the dispatcher's night guard for the info tools and all phase-`*` mutations.
2. Alternatively, narrow `scout_field_visit` to `phase:'morning/afternoon/evening'` at the registry declaration; the general filter fix is preferred because it covers every phase-`*` mutation tool.

## Evidence citations

`src/farmbench/tools/registry.ts#availableToolsForState:471-490`, `#TOOLS_BY_PHASE:426-442`; `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase:118-126`; `src/farmbench/runner/dispatcher.ts#availableTools:1453-1469`, `#availableToolsForSession:482-497`; `--seed 1` probe `probes/out-visibility.json` fields `visibility.*.availableState`, `counts.availableState`.
