# 01 — Tool exposure

## Question

Is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?

## Verdict

**Pass for `get_observation`; partial for the four-level selector.** The tool is registered, admitted, provider-visible and routed from a fixed-seed session. The `missing` level is reachable through the CLI and provider session but is silently mapped to `full` inside the scenario library (F-07).

## Live call chain (source-verified)

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` registers `get_observation` at order 0 (phase `*`).
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` includes the observe entries; `#findTool` and `#providerVisibleTools` return it. Probe result: `found=true`, `isAgentAdmitted=true`, `providerVisible=true`.
- `src/farmbench/runner/dispatcher.ts#invokeTool` → `invokeToolCore` → `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (dispatch call at `dispatcher.ts:1086`). For `get_observation` this injects the current-day transcript, applies `applyObservability`, binds the projection to `session.observability`, and stores the last projected view for `mode:'delta'`.
- `src/farmbench/runner/dispatcher.ts#createSession` parses `options.observability` through `src/farmbench/runner/observability.ts#parseObservabilityLevel`, so all four levels flow into the session.
- CLI entry points accept all four levels: `src/farmbench/cli/commands/run.ts` (`--observability full|noisy|delayed|missing`), `src/farmbench/season/cli.ts`, and `src/farmbench/providers/session.ts#ProviderDayOptions`.
- `src/farmbench/runner/scenario-library.ts#runScenario` maps a run-config `observabilityLevel === 'missing'` to `full` for the three-level scenario/difficulty path (`runner-scripts.md` documents this). That makes `missing` unreachable through named scenarios (F-07).

## Runtime probe (`runtime-probed`, seed 1)

```text
createRun({seed:'1'}) → createSession(run, …, {observability:'delayed'})
invokeTool(session, 'get_observation', {}) → { ok: true, code: 'OK', … }
```

- Returned data contained `fields`, `herds`, `workOrders`, `notices`, `alerts`, `deadlines`, `observability.level = "delayed"`, `observability.reportKey`, and `observability.notes`.
- Calling `get_observation` with `{mode:'delta'}` on the same session returned a delta envelope (`yearIndex`, `day`, `phase`, `date`, `fromTick`, `toTick`) rather than the full 63-key observation.

## What works

- `get_observation` is reachable from the public tool surface at every phase.
- The session-level fidelity selector is wired to the dispatcher; all four levels produce a callable observation.
- The `reportKey` is deterministic and seed-commitment shaped for non-full levels.

## What is broken or missing

- **F-07 (Medium):** `missing` cannot be selected through the scenario library; `runScenario` returns `observability: 'full'` while retaining the `missing` label as an alias. An operator running a named scenario labelled missing would evaluate a full-fidelity run.
- **F-10 (Low):** `get_observation`'s input schema for `mode` is `{ "not": { "type": "null" } }` rather than an enum (`full|delta`). An invalid mode string is silently treated as `full` by `observationModeFromArgs`, so a model can believe it requested a delta and receive a full payload.

## Fixes

1. **F-07:** either extend `assertScenarioLibrary` and `runScenario` to accept all four levels, or reject `missing` loudly when a scenario requests it; do not report a `missing` run as `full` without an explicit downgrade field.
2. **F-10:** publish `mode` as `{ type: 'string', enum: ['full', 'delta'] }` in the `get_observation` schema and reject other values at the tool boundary instead of falling through to `full`.
