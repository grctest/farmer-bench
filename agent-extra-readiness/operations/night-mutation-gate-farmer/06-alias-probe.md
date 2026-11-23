# Stage 6 — Alias probe

## Question

Can a mutation slip through under an aliased tool name or argument variant?

## Intended contract (docs)

`lat.md/tool-domains.md#Argument normalization` says `TOOL_ARG_ALIASES`/`normalizeToolArgKeys` mirror persisted snake_case ids onto camelCase at the invoke boundary, and `lat.md/runner-internals.md#Replay timelines and perturbation` describes perturbed tool names being translated back to canonical calls. `lat.md/tool-domains.md#Result codes` supplies `UNKNOWN_TOOL` for unresolvable names. The suspected seam is that an alias might be resolved *after* the gate, inheriting a one-time check.

## What works

- **Tool-name aliases do not bypass the gate — they never resolve.** On a forced Night session, `plant_field_v2`, `Plant_Field`, `plant-field` and `plantField` all returned `ok:false, code:'UNKNOWN_TOOL'`. `src/farmbench/runner/dispatcher.ts#findTool` call at `:937` is a direct `TOOL_BY_NAME.get(name)` (`src/farmbench/tools/registry.ts#findTool:447-449`); there is no alias resolution at the dispatcher, so an alias cannot select a different (readOnly) definition.
- **Argument variants do not bypass the gate.** `invokeTool('plant_field', {field_id:'F-001', crop_id:'corn', dry_run:true})` at Night returned `PHASE_NOT_ALLOWED`: the gate at `invokeToolCore:1001-1022` reads only the tool definition and `args.dry_run`, while `normalizeToolArgKeys` is applied later inside the handler call at `:1308`. Alias normalization therefore cannot change gate classification.
- **No `get_*` mutation tool exists to exploit the naming exemption.** Registry scan: 141 `get_*` tools, 0 mutators (`getMutators: []`). Perturbation aliases (`perturbedToolName`/`translatePerturbedCall` in `src/farmbench/runner/perturbation.ts`) are translated by the provider layer before dispatch and still arrive as canonical names.
- **No readOnly-declared tool mutates state.** 142 readOnly tools invoked at Night produced 0 state changes (stage 2), so even a mislabelled read cannot be turned into a Night mutation today.

## What is broken or missing for an AI agent

- **No verified alias bypass is a passing result, not a defect.** The prompt's suspected "mutation slips through under an alias" seam is absent from this tree; it is recorded here as evidence rather than a finding.
- **The safety property depends on a name convention with no assertion.** `name.startsWith('get_')` is treated as synonymous with read-only at `dispatcher.ts:1005-1006`, `registry-types.ts#isReadOnlyTool:103-105`, and `registry.ts#toolViewFor:529`. If a `get_*` mutation tool is ever registered, the gate silently stops covering it; nothing in `scripts/check-architecture.ts` or the registry construction asserts the invariant.
- **`UNKNOWN_TOOL` for an alias is a dead end** — the response does not suggest the canonical name, so a provider using a perturbed/legacy alias gets no recovery hint even though `TOOL_ARG_ALIASES` documents tolerance for argument spellings.

## Fix

1. Add a module-load assertion in `src/farmbench/tools/registry.ts` (next to the duplicate-name check at `:411-420`) that `isReadOnlyTool(tool) || !tool.name.startsWith('get_')` is never contradicted by a state-mutating handler; use `isReadOnlyTool` at the dispatcher gate so one predicate governs gating, provider views and observations.
2. Optionally export a canonical-name lookup hint in `UNKNOWN_TOOL` data for near-miss names using the perturbation alias table, so aliased callers can retry.
3. Keep a `--seed 1` probe in CI that replays the four name aliases and the snake_case argument variant at Night and asserts `UNKNOWN_TOOL`/`PHASE_NOT_ALLOWED` respectively.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeToolCore:937,1001-1022,1308`; `src/farmbench/tools/registry.ts#findTool:447-449`, `#toolViewFor:529`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:206-240`, `#normalizeToolArgKeys:247-264`, `#isReadOnlyTool:103-105`; `src/farmbench/runner/perturbation.ts`; probe `probe.out` (`aliases`, `registryScan`).
