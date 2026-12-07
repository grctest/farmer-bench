# Stage 5 - Advanced tools

Are regime controls reachable on the public tool surface?

## What works

- `get_climate` is registered in `advancedSystemsToolEntries` as order 114 on
  the `climate` domain, phase `*`, read-only
  (`src/farmbench/tools/registry/advanced-systems.ts:2359-2390`).
- The climate system itself is installed by default in the system list
  (`src/farmbench/engine/systems.ts:167`), so the regime is live without an
  opt-in tool call.

## What is broken or missing

- There is **no control**: no tool sets, forces or resets a regime. The only
  regime entry is the read. The prompt's stage 5 asks whether controls are
  reachable; the answer is no. An agent can observe the regime but cannot
  choose a strategy that changes it, and an evaluator cannot force a regime to
  test a scenario without editing run config.
- The `variableRegimeEnabled` flag is only reachable through run config or
  system options (`weather.ts:1277-1279`,
  `src/farmbench/engine/run-config.ts`), not through any tool.

## Fix

- Add an operator/evaluator-only `manage_climate` tool with `force` and
  `reset` actions behind the same authorization pattern used for other
  scenario controls, or explicitly document that regimes are exogenous and
  unchangeable so the agent does not search for a control that does not exist.
