# 01 — Tool exposure

**Verdict: works.** The observe tool and the readiness-named chore tool are registered, provider-visible, schema-exported, phase-admitted and callable from a fixed-seed run.

## Contract

- `lat.md/tools.md#Tool registry` — `TOOL_REGISTRY` is the immutable superset, `availableToolsForState` narrows by phase/state, `providerVisibleTools` hides placeholder tools.
- `lat.md/tools.md#Observations` — the agent's farm truth arrives through `get_observation` as an `Observation`.
- `lat.md/community-welfare.md#Animal care` — care is recorded through `CARE_TASKS` / `husbandry_task`.

## Source trace

| Stage | Symbol | File |
|---|---|---|
| Observation tool | `get_observation` | `src/farmbench/tools/registry/observe.ts:328` (`phase: '*'`) |
| Chore tool | `husbandry_task` | `src/farmbench/tools/registry/animal-care.ts:370` (`phase: 'M/A/E'`, `available: state.livestock.length > 0`) |
| Dispatcher route | `invokeTool` → registry lookup → handler → invariant + idempotency commit | `src/farmbench/runner/dispatcher.ts` |
| Admission filter | `availableToolsForState` | `src/farmbench/tools/registry.ts:1092` |
| Provider visibility | `providerVisibleTools` | `src/farmbench/tools/registry.ts:1006` |
| Schema export | `exportToolSchemas` | `src/farmbench/tools/registry.ts:1208` |

## Runtime probe (`probes/probe-01-tool-exposure.seed1.out`)

`seed = "1"`, `createRun` → `createSession` → `invokeTool`:

- `get_observation`: `registered: true`, `phase: "*"`, `providerVisible: true`, `admittedMorning: true`, `schemaExported: true`, call returns `ok: true, code: "OK"`.
- `husbandry_task`: `registered: true`, `phase: "M/A/E"`, `providerVisible: true`, `admittedMorning: true`, `schemaExported: true`, and a `task: "inspect"` call on `H-001` returns `ok: true, code: "OK"`.
- The observation payload contains `readiness` with keys `["crew", "herdCare"]` and one herd row (`H-001`) on day 1.

## Findings

- None blocking for this stage. The exposure path is intact end-to-end.
- Supporting weakness (see `06-action.md`): `husbandry_task`'s `task` property is exported as a bare `{"type":"string"}` with no enum, and its `description` omits `pen_cleaning`, `milking`, `tank_check`, `breeding` and `pond`, so the accepted vocabulary is not discoverable from the tool surface.
