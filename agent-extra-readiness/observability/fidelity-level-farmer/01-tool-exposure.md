# Stage 1 — Tool exposure

## Question

Is the observe tool registered, routed by the dispatcher, and callable from a fixed-seed `--seed 1` run at all four fidelity levels?

## Intended contract (docs)

`lat.md/tool-catalog.md#Observation and memory` states `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` exposes farm and document reads (including live insurance, wellbeing, co-op-equity and safety status). `lat.md/tools.md#Observations` says `src/farmbench/engine/observe.ts#buildObservation` projects the compact view and that "the provider loop rebuilds this view per round." `lat.md/runner-internals.md#Turn transcripts` names `observationWithSessionContext` as the dispatcher seam that attaches session context. `lat.md/providers.md#Fidelity and perturbation` says `src/farmbench/runner/observability.ts#applyObservability` applies fidelity at the prompt boundary.

## What works

- **Registration and routing are real.** The `--seed 1` probe found `findTool('get_observation')` registered and `isReadOnlyTool(get_observation) = true`. It is one of 427 registered tools (`fidelity-main.ts` §I).
- **Callable at all four levels through the public dispatcher.** `createSession(run, …{observability: level})` + `invokeTool(session, 'get_observation', {})` returned `ok: true`, `code: OK` for `full`, `noisy`, `delayed`, `missing`, with `session.observability` echoing the requested level.
- **Level parsing is live and accepts all four names.** `parseObservabilityLevel('missing')` returned `missing`; `OBSERVABILITY_LEVELS = ["full","noisy","delayed","missing"]`.
- **Enabling-tool schemas are live.** `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` / `#fallbackArgKeysFor` / `ALL_TOOL_ARG_KEYS` are consumed at `src/farmbench/tools/registry.ts:238,243,297,338,342` (grep), so an agent can send real handler arguments, not just `action`.

## What is broken or missing for an AI agent

- **`missing` cannot be created through `createRun`.** The same probe shows `createRun({seed:'1', observability:'missing'})` throws `unknown observability level: missing`. The CLI (`bun run farmbench run --seed 1 --observability missing`) still exits 0 and observes `observabilityLevel: missing`; session-level `missing` also works. Three surfaces therefore disagree about whether `missing` exists (see finding F4).
- **No fidelity-status or canonical-read tool.** Filtering all 427 tool names for `observ|fidelity|noisy|delayed|missing` returned only `get_observation`. There is no `get_observability_status` or `get_canonical_observation`, so an agent cannot ask which level is active or verify a suspected noisy value (finding F7).
- **Full fidelity is undisclosed in the prompt.** `buildDayPrompt` at `full` does not contain the word `full` or an `observability` meta block, while `noisy` does (probe §I: `mentionsLevel=false` vs `true`). An agent cannot tell from the prompt that it is at the reference level.

## Fix

1. Make `createRun` accept the same level union the CLI/session accept, or reject `missing` consistently at all three boundaries (finding F4).
2. Add read-only `get_observability_status` and `get_canonical_observation` tools to `observabilityToolEntries`, visible through `providerVisibleTools` at every level.
3. Emit the active level and its projection rules in the prompt for `full` as well as the other levels.

## Evidence citations

`src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/runner/dispatcher.ts#invokeTool:852`, `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:41-69`, `src/farmbench/runner/observability.ts#OBSERVABILITY_LEVELS:22-27` / `#parseObservabilityLevel:50-57`, `src/farmbench/tools/registry.ts:238-342`; `--seed 1` probe fields `get_observation registered/readOnly`, `call level=… ok=true`, `createRun(missing)=THREW`, `toolCount=427`.
