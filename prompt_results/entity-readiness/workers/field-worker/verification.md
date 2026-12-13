# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed: 42. Ruleset: current/standard. Opening scenario: default `buildOpeningState` (`src/farmbench/engine/scenario.ts`). Horizon: 365 days.
- Persona: AI agent playing one season with hired field workers executing crop work, scouting, soil tests, irrigation and harvest support.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding, trace and line reference |
| committed-artifact | none relied on; the previous run in this folder was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved"/"remaining" list, re-checked |

## Prompt caveat re-check

- `ONBOARDING_RAMP_DAYS = 14`, `ONBOARDING_HOURS_MULTIPLIER = 1.25` and `VAGUE_HOURS_MULTIPLIER = 1.5` are live (`labour-ramp.ts:4-20`, `task-assignments.ts:203`).
- `5 × max(0, hours − 8)` and −12 Night recovery are live (`labor.ts:163-168`, `labor-system.ts:104-113`).
- `soil_test` is a direct action with real 1–3 business-day latency (`field-work.ts:1032-1390`, `soil-test.ts:391-402`).
- The prompt's flower-cutting-crew and food-bank items belong to other entities and were not re-audited here.

## Documents read

- `lat.md/machinery-labor.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`,
  `lat.md/precision-agronomy.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`,
  `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`,
  `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`,
  `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `README.md`/`CHANGELOG.md`.
- Missing in this checkout: `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`,
  `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
  Recorded as a documentation-availability limitation, not a source finding.

## Source files read

`engine/labor.ts`, `labor-system.ts`, `labour-management.ts`, `labour-ramp.ts`, `task-assignments.ts`,
`workforce.ts`, `worker-performance.ts`, `crew-morale.ts`, `soil-test.ts`, `crop-completion.ts`,
`scheduler/index.ts`, `scheduler/capacity.ts`, `delegation.ts`, `finance-system.ts`,
`strip-trials.ts`, `tools/registry/field-work.ts`, `field-work-irrigation-gates.ts`, `labor.ts`,
`labor-payroll.ts`, `labor-performance.ts`, `workforce.ts`, `info-economy.ts`,
`registry-work-order-activation.ts`, `runner/dispatcher.ts`, `catalog/data/labour/labour.json`.

## Environment limitations

- `lat locate` / `lat search` returned no sections; direct reads were used.
- No EIO was encountered; no path was skipped.

## Method limits

No fixed-seed season was run. Field-worker economic viability is reported separately and is not demonstrated.
