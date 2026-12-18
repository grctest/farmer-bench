# Stage 1 - Tool exposure

**Verdict:** WORKS-WITH-GAPS

**Question:** is the observe tool registered, routed by the dispatcher and callable
from a fixed-seed run?

## What works

- `get_observation` is registered in `src/farmbench/tools/registry/observe.ts:312-362`
  (`observeToolEntries`, order 0, `phase: '*'`, no `available` predicate).
- It is assembled into the immutable registry by `src/farmbench/tools/registry.ts:134`
  and sorted by `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (`registry.ts:844-905`).
- `src/farmbench/tools/registry.ts#availableToolsForState` (`registry.ts:1054-1088`)
  applies only phase, `available`, prerequisite and livestock gates; `get_observation`
  has none, so it is admitted in every interactive phase and in reflection.
- The dispatcher route is `src/farmbench/runner/dispatcher.ts#invokeTool`
  (`dispatcher.ts:944`) -> `invokeToolCore` (`dispatcher.ts:1084`) -> `findTool`
  (`registry.ts:1002`). The observation tool is read-only and returns the same state.
- The provider loop does not even need a tool call: `src/farmbench/providers/prompt.ts#buildDayPrompt`
  (`prompt.ts:497`) rebuilds `buildObservation` every round (`prompt.ts:523-539`), so
  the deadline slice is in the prompt by default.
- `get_upcoming_obligations` is likewise registered at
  `src/farmbench/tools/registry/finance.ts:1128-1193` (order 26.5, `phase: '*'`) and
  admitted with no gate.
- A fixed-seed run is a real public entry: `farmbench run [--seed <value>]` is
  declared at `src/farmbench/cli.ts:26`, routed by
  `src/farmbench/cli/commands/run.ts#runRunCommand`, and the scripted driver defaults
  to the dispatcher path (`src/farmbench/runner/scripted.ts:461-465`). Settings
  default to a fixed seed (`lat.md/cli-and-operations.md` describes
  `src/farmbench/settings.ts#resolveSeed` returning `'1'` in fixed mode).

## What is broken or missing

- **Documented `get_observation` options are not expressible.** The handler reads
  `includeProvenanceGapReport` (`observe.ts:323-329`), and `lat.md/providers.md`
  documents `get_observation({mode:'delta'})` (line 79). The generated provider
  schema for `get_observation` contains neither `mode` nor
  `includeProvenanceGapReport`: `readToolArgKeys` (`registry.ts:346-389`) keeps only
  `READ_ARG_ALLOWLIST` keys and described ids (`registry.ts:304-328`), and the
  fallback inventory has no entry for them
  (`src/farmbench/tools/input-schema-fallbacks.json`). Dispatch validation uses the
  same narrowed closed schema (`registry.ts:882-884`), so a provider call with
  either argument is a `VALIDATION_ERROR`. Only an invoke-context caller could set
  the provenance flag, and no caller does.

## Fix

- Give `get_observation` a hand-written closed schema (or add `mode` and
  `includeProvenanceGapReport` to `READ_ARG_ALLOWLIST`) so the documented delta and
  provenance options are reachable, and keep the narrower no-arg default.

## Evidence chain

`observeToolEntries` (`observe.ts:312`) -> `TOOL_REGISTRY` (`registry.ts:844`) ->
`availableToolsForState` (`registry.ts:1054`) -> `invokeTool` (`dispatcher.ts:944`)
-> `buildObservation` (`observe.ts:4013`) -> `Observation.deadlines`
(`observe.ts:3433`).
