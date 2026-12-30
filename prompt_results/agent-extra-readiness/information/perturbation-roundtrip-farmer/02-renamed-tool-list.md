# Stage 2 — Renamed tool list

**Question:** does `perturbedToolList` give the model consistent renamed names
for the phase's tools?

## What the contract says

`lat.md/runner-internals.md#Session snapshots and perturbation` describes the
`renamed` profile as a `_v2` tool-name suffix applied at the provider boundary.
`lat.md/providers.md#Fidelity and perturbation` says the perturbation rewrites
names and field labels and that the provider session accepts the profile on its
day options.

## Live caller chain

- `perturbedToolList` (`src/farmbench/runner/perturbation.ts#perturbedToolList`,
  lines 141–147) is called by:
  - `applyPromptPerturbation` (`src/farmbench/runner/perturbation.ts#applyPromptPerturbation`,
    lines 234–236);
  - `playToolNames` (`src/farmbench/runner/play.ts`, line 132) for the human
    play surface.
- The native provider schema list is built by
  `providerToolsForSession` (`src/farmbench/providers/prompt.ts#providerToolsForSession`,
  lines 1118–1137), which maps every visible schema to
  `perturbedToolName(schema.name, perturbation)` and reorders schema properties.
  Its live caller is `runProviderDay` (`src/farmbench/providers/session.ts`,
  lines 771–772).
- `perturbedToolName` / `canonicalToolName` are the inverse pair
  (`src/farmbench/runner/perturbation.ts`, lines 108–134).

## What works (runtime-probed)

`probes/probe-02-tool-list-reversibility.seed1.ts` checks the whole live
registry:

- `toolCount: 520`.
- `nonReversible: []` — every canonical name round-trips through
  `perturbedToolName(..., 'renamed')` then `canonicalToolName(..., 'renamed')`.
- `collisions: []` — no perturbed name collides with another name or with a
  canonical registry entry.
- `suffixInCanonical: []` — no registry tool already ends in `_v2`.
- `perturbedPreservesLength: true`.

`probes/probe-01-roundtrip-provider-day.seed1.out` shows the renamed turn
emitted `['order_input_v2', 'start_work_order_v2', 'get_field_status_v2',
'get_work_orders_v2', 'get_observation_v2']` and all five tools dispatched
successfully. The `Available tools:` line under `renamed` contains
`get_observation_v2` and does not contain canonical `get_observation`
(probe 2 `promptSurface.availableLineHasCanonicalGetObservation: false`).

## What is broken

### H3 — renamed names are not the only tool names in the prompt

`probes/probe-03-prompt-surface.seed1.out` shows, under `perturbation: renamed`:

- `Available tools:` uses `_v2` names.
- `Core tool args:` uses canonical `plant_field(...)` (and no `_v2`), because
  `renderCoreToolSignatures` never consults the perturbation profile for the
  name portion.
- Template lines mention canonical names (`repair_machine`).
- The observation's alert `enablingTool` values are canonical: probe 1 records
  `enablingTools: ["manage_livestock", "record_farm_plan", "repair_machine", …]`
  under both baseline and renamed.

An AI agent sees mixed naming and can call canonical names; early tests would
not catch an agent that never learned the alias.

### H3 — the truncated list marker receives the suffix

`probes/probe-03-prompt-surface.seed1.out` shows:

```text
store_grain (+320 more in native schemas)_v2
```

This is a malformed tool-list line, not a renamed tool. It also means the
`Available tools:` line under `renamed` no longer equals the names exposed by
`playToolNames` or the native schemas.

## What is missing for an AI agent

There is no single visible-tool-name projection shared by the text prompt, the
core argument cheat-sheet, the template and alerts. Only the `Available tools`
line and the native schemas use `perturbedToolName`. To make the rename a real
interface variant, every tool reference the agent can see in one turn should be
passed through the same alias map, while canonical names stay internal to the
dispatcher and state.

**Fix:** add `visibleToolName(name, perturbation)` and use it in
`renderCoreToolSignatures`, template rendering and alert projection; keep
`perturbedToolList` for structured lists only, and exclude the
`(+N more …)` marker from the transform.

## Verdict for this stage

**Pass for the structured tool list and native schemas; FAIL for overall prompt
consistency (H3).** The bijection is clean and reversible; the exposure is not.
