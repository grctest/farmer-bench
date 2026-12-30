# Stage 1 — Perturbation contract

**Question:** does `applyPromptPerturbation` rewrite only prompt text and leave
canonical state untouched?

## What the contract says

`lat.md/providers.md#Fidelity and perturbation` states that observability and
perturbation "change what the model sees, never canonical state" and that the
profile "rewrites names and field labels while translating calls back".
`lat.md/runner-internals.md#Session snapshots and perturbation` adds that the
profiles are applied at the provider boundary only and that
`translatePerturbedCall` maps calls back before dispatch so tools, state and
canonical call semantics never change.

## Live caller chain

`applyPromptPerturbation` (`src/farmbench/runner/perturbation.ts#applyPromptPerturbation`,
lines 222–258) is a pure `string → string` helper.

- `src/farmbench/providers/prompt.ts#buildDayPrompt` line 693 calls it on the
  assembled `basePrompt`, and stores its result as `prompt`.
- `buildDayPrompt` is called by
  `src/farmbench/providers/session.ts#runProviderDay` line 792, and by
  `src/farmbench/runner/play.ts` line 318 (`buildPlayPrompt`).
- `runProviderDay` is called by
  `src/farmbench/season/attempt.ts#executeAttempt` line 590, which is driven by
  `orchestrateSeason` and the season/`run --driver ai` CLI.

The helper touches no session, no engine state and no registry. It also adds
`Interface variant:` hint lines for `reworded`, `reordered` and `units`.

## What works (runtime-probed)

`probes/probe-02-tool-list-reversibility.seed1.ts`:

- `buildDayPrompt(session, 0, 20_000, 'none', [], { perturbation: 'renamed' })`
  leaves `snapshot(session.run).stateHash` unchanged (`buildDayPromptStateUnchanged: true`),
  and reports `window.perturbation: "renamed"`.
- `applyPromptPerturbation` changes only the `Available tools:` line on a
  two-line sample (`applyPromptPerturbationChangesOnlyToolLine: true`).
- On the live prompt, the `Available tools:` line carries `_v2` names
  (`get_observation_v2` present); no `_v2` alias leaks anywhere else
  (`aliasLeaksBeyondAvailableLine: []`).

## What is broken

### H3 — the `Available tools` rewrite corrupts the truncation marker

`buildDayPrompt` publishes the line as
`Available tools: <names> (+<N> more in native schemas).`
(`src/farmbench/providers/prompt.ts#buildDayPrompt`, lines ~657–666).

`applyPromptPerturbation` matches the whole line and calls
`perturbedToolList(list.split(', '), id)`
(`src/farmbench/runner/perturbation.ts#applyPromptPerturbation`, lines 231–238).
The final chunk is not a tool name: it is
`last_tool (+320 more in native schemas)`. The suffix is appended to that
whole chunk.

Observed in `probes/probe-03-prompt-surface.seed1.out`:

```text
... get_upkeep_v2, store_grain (+320 more in native schemas)_v2.
corruptedMoreMarker: true
```

This makes the prompt visibly malformed under `renamed` (and, by construction,
under any future suffix profile). The model cannot distinguish the marker from
part of a tool name, and the list no longer matches the native schema surface.

**Fix:** construct the `Available tools` line from structured names (or have
`applyPromptPerturbation` split the ` (+` marker from the comma list before
mapping). Do not run `perturbedToolList` over free text.

### H3 — the rest of the prompt is not rewritten at all

`applyPromptPerturbation` only rewrites the `Available tools:` line and adds a
variant hint. Other prompt sources remain canonical:

- `renderCoreToolSignatures` in
  `src/farmbench/providers/prompt.ts#renderCoreToolSignatures` (lines 1002–1043)
  renders `name(args)` from the canonical `CORE_TOOL_ARGUMENTS` map without
  applying `perturbedToolName`.
- `PROMPT_TEMPLATE_LINES` reference canonical tool names (for example
  `start_work_order`, `repair_machine`, `plant_field`).
- Observation alert `enablingTool` values are canonical (see stage 2).

Observed in `probes/probe-03-prompt-surface.seed1.out`:
`coreLineSample` starts `Core tool args: plant_field(field_id,crop,seed_units,…)`
under `renamed`.

This is not a state-corruption defect by itself because
`canonicalToolName` accepts an already-canonical name, but it defeats the
purpose of the renamed profile: the agent is shown two naming systems and can
ignore the intended alias surface.

**Fix:** build a single canonical→visible alias map for the turn and use it
for every tool-name presentation (core signatures, template placeholders,
alert `enablingTool`). Keep the translation helper separate from presentation
code.

## Verdict for this stage

**Pass on the state-purity contract; FAIL on lossless prompt rewriting (H3).**
The helper never touches canonical state, but the rewrite is not a faithful
transformation of the prompt's tool surface.
