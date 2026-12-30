# 07 — Phase transition

## Question

When the phase opens, does the tool become both listed and callable without a stale lock?

## Contract

- `lat.md/simulation.md#Phase clock` — morning, afternoon and evening are interactive (10 rounds each); night is non-interactive with zero rounds; reflection reserves 10 rounds.
- `lat.md/tools.md#Dispatcher sessions` — `invokeToolCore` enforces the phase and interactive-clock gates and a three-strike lock that clears at the next phase.
- `lat.md/tool-domains.md#Registry groups` — `toolsForPhase` normalizes phase codes; `availableToolsForState` is phase- and state-aware.

## Source trace

| Symbol | Location | Behaviour |
|---|---|---|
| `isToolAvailableInPhase` | `src/farmbench/tools/registry-types.ts:153` | matches `'*'` or a declared phase segment, normalizing codes through `PHASE_CODES` (`:137`) |
| `toolsForPhase` | `src/farmbench/tools/registry.ts:1075` | normalizes the requested phase and reads `TOOLS_BY_PHASE` |
| `advanceInteractivePhase` | `src/farmbench/runner/phase-advance.ts:229` | evening advances through night and lands on next-day morning in one transition |
| `availableTools` cache | `src/farmbench/runner/dispatcher.ts:1759` | caches names by state identity + phase; hash check under `FARMBENCH_VERIFY_CACHE` |
| `advanceSessionPhase` | `src/farmbench/runner/phase-advance.ts` | commits the closed phase and ticks the clock |

`get_info_network` and `scout_field_visit` declare `phase: '*'`, so they remain in `toolsForPhase` for all phases. `manage_consultation` declares `M/A/E` and is the phase-gated control case.

## Probe evidence (`runtime-probed`, seed 1)

`probes/probe-registry-visibility.seed1.out`:

- `end_phase` morning → afternoon (`code: OK`), then afternoon → evening (`code: OK`).
- In each phase, `availableToolsForState`, `availableTools(session)`, native schemas and the prompt line all contain both `get_info_network` and `scout_field_visit`; no stale lock appears after the phase boundary.
- `availableSetEqualsSession: true` in morning, afternoon and evening.
- `scout_field_visit` invocations after the transitions return `ok: true` (evening call recorded in the invocation block).

`probes/probe-alias-and-phase.seed1.out`:

- `manage_consultation` (`M/A/E`) is listed and returns `ok: true, code: OK` for `{ action: 'status' }` in morning, afternoon and evening across real `end_phase` transitions.

`probes/probe-decision-effect.seed1.out` (reflection):

- `get_info_network`: listed `true`, call `{ ok: true, code: OK }`.
- `scout_field_visit`: listed `false`, call `{ ok: false, code: PHASE_NOT_ALLOWED }`.
- Discovery and dispatch agree exactly in reflection.

`probes/probe-night-gating.seed1.out` (forced night):

- `availableToolsForState` and `availableTools` list 223 tools, including `scout_field_visit` and `get_info_network`; native schemas and prompt line both contain them.
- `get_info_network` call: `ok: true, code: OK` (read-only tools remain callable per `dispatcher.ts:1285`).
- `scout_field_visit` call: `ok: false, code: PHASE_NOT_ALLOWED`.

## What works

- Across real interactive phase transitions, neither information tool is stale-locked; the availability cache is phase-keyed and re-evaluated.
- Reflection gating is consistent between discovery and dispatch.
- Read-only `get_info_network` remains discoverable and callable in reflection and even in a forced night state.

## What is broken or missing

- **Finding 1 (Medium):** in a night state, mutation tools including `scout_field_visit` are listed in discovery but rejected with `PHASE_NOT_ALLOWED`. The standard provider loop never offers a night round (`advanceInteractivePhase` skips night), so this is limited to forced/resumed night sessions and host views that call `availableToolsForState(state, state.clock.phase)` directly (e.g. `src/_elysia/app/src/sessions/observation.ts:5155`). Exact fix in [findings-and-fixes.md](findings-and-fixes.md#1-night-phase-discovery-advertises-mutation-info-tools-that-reject).

## Evidence classes

`source-verified`: phase index, interactive transition, night gate.
`runtime-probed`: seed-1 transitions, reflection and forced-night calls.

