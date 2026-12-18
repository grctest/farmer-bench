# Stage 1 - Tool exposure

**Question:** is the observe tool registered, routed by the dispatcher and
callable from a fixed-seed run, and is the readiness-named care tool on the
same surface?

**Verdict: WORKS for registration and routing; the care tool's visibility to
text-only agents is broken (H4).**

## Design-doc expectations

- `lat.md/tools.md` (Agent tools): "Agents act only through a phase-gated tool
  registry executed by transactional dispatcher sessions." `TOOL_REGISTRY` is
  the immutable superset, `availableToolsForState` narrows by phase and farm
  state, and `invokeTool` decides admission.
- `lat.md/tools.md` (Observations): the `readiness` view is part of the compact
  observation, alongside `pendingInputs`.
- `lat.md/tool-catalog.md` (Observation and memory): `observeToolEntries` starts
  with `get_observation` at order 0, phase `'*'`.

## Evidence

| Link | Location |
|---|---|
| `get_observation` entry (order 0, phase `*`, no prerequisite) | `src/farmbench/tools/registry/observe.ts#observeToolEntries`, observe.ts:313-380 |
| Registry assembly | `src/farmbench/tools/registry.ts` `orderedTools` spread at registry.ts:134; `TOOL_REGISTRY` at 844-906; duplicate-name guard at 909-917 |
| Phase/state admission | `registry.ts#availableToolsForState`, registry.ts:1054-1088 |
| Name lookup | `registry.ts#findTool`, registry.ts:1002 |
| Dispatcher boundary | `src/farmbench/runner/dispatcher.ts#invokeTool`, dispatcher.ts:944; `invokeToolCore`, dispatcher.ts:1084 |
| Care tool entry | `src/farmbench/tools/registry/animal-care.ts#husbandry_task`, animal-care.ts:360-381 (phase `M/A/E`, `available` when livestock exists, prerequisite `livestock`) |
| Care tool spread | registry.ts:200 (`...animalCareToolEntries`) |
| Herd status read | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, foundation.ts:134-169 and 1316-1340 |
| Committed order artifact | `docs/reference/tools.json`: `toolCount: 517`; `get_observation` index 0, `husbandry_task` index 351, `manage_livestock` index 317, `get_herd_status` index 452 |

**Live-caller chain (static, fixed-seed run):** CLI `run --seed` ->
`createRun` -> `createSession` -> `invokeTool('get_observation')` ->
`availableToolsForState` admits it (phase `*`, no prerequisite) ->
handler returns `buildObservation(state, ...)` (`observe.ts#buildObservation`)
-> result data bounded by `dispatcher-transcript.ts#boundToolResultData`.
The same chain admits `husbandry_task` once `state.livestock.length > 0`
(the opening farm ships herd `H-001`, `src/farmbench/engine/scenario.ts:223-237`).

## What works

- `get_observation` is registered exactly once, available in every phase, and
  routed by the dispatcher. It is rank 0 in the committed tool order.
- `husbandry_task` is registered in the livestock domain and admitted on any
  run with livestock; the opening farm has one.
- `get_herd_status` is a provider-visible foundation read in every phase.

## What is broken or missing

- `docs/reference/tools.json` orders 517 tools. The text prompt emits at most
  `MAX_PROMPT_TOOL_NAMES` = 200 (`src/farmbench/providers/prompt.ts:217`), and
  `husbandry_task` sits at index 351. `manage_livestock` (317) is promoted by
  the due-herd branch (`prompt.ts:350-352`) but `husbandry_task` is not, and it
  is absent from `EXPANSION_TOOL_NAMES` (`prompt.ts:236-268`) and from the
  argument cheat-sheet (`CORE_TOOL_ARGUMENTS`, `prompt.ts:161-204`).
- `lat.md/providers.md` line 81 claims due herd care front-loads its enabling
  tools; the code front-loads a different tool.

## Fix

In `src/farmbench/providers/prompt.ts#visibleToolNames`, push
`herd.enablingTool` (and, after H1/H2, each per-reason enabling tool) instead
of the literal `manage_livestock`; add `husbandry_task` to
`EXPANSION_TOOL_NAMES` and `CORE_TOOL_ARGUMENTS`. See
[findings-and-fixes.md](findings-and-fixes.md) H4.
