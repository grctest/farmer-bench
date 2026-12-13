# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed: 42. Ruleset: current/standard. Opening scenario: default `buildOpeningState` (`src/farmbench/engine/scenario.ts`). Horizon: 365 days.
- Persona: AI agent playing one season with hired operators as default working capacity.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding, trace and line reference |
| committed-artifact | none relied on; the previous run in this folder was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved"/"remaining" list, re-checked |

## Prompt caveat re-check

- `COLD_START_UPSET_PCT` and `COLD_WEAR_MULTIPLIER` exist (`machinery.ts:1654`, `206`) and are consumed by `machine-capability.ts` and `machinery-system.ts`.
- `workWindowGateForOrder`/`workWindowOperationForOrder` exist in `work-windows.ts`.
- Default role operator: `labor.ts:343`.

## Documents read

- `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`,
  `lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/catalog-loaders.md`,
  `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`,
  `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`,
  `lat.md/compliance-trade.md`, `lat.md/community-welfare.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `README.md`/`CHANGELOG.md`.
- Missing in this checkout: `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`,
  `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
  Recorded as a documentation-availability limitation, not a source finding.

## Source files read

`engine/labor.ts`, `labor-system.ts`, `labour-management.ts`, `labour-ramp.ts`, `workforce.ts`,
`worker-performance.ts`, `crew-morale.ts`, `task-assignments.ts`, `machinery.ts`,
`machinery-system.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`,
`scheduler/machine-capability.ts`, `work-windows.ts`, `state/invariants.ts`,
`state/invariants-sensing-marketing-water.ts`, `state/invariants-community.ts`,
`tools/registry/labor.ts`, `labor-payroll.ts`, `labor-performance.ts`, `workforce.ts`,
`delegation.ts`, `advanced-systems.ts`, `registry-work-order-activation.ts`, `runner/dispatcher.ts`,
`catalog/data/labour/labour.json`.

## Environment limitations

- `lat locate` / `lat search` returned no sections; direct reads were used.
- No EIO was encountered; no path was skipped.

## Method limits

No fixed-seed season was run. Operator economic viability is reported separately and is not demonstrated.
