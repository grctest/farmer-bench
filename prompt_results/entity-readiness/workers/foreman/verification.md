# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed: 42. Ruleset: current/standard. Opening scenario: default `buildOpeningState` (`src/farmbench/engine/scenario.ts`). Horizon: 365 days.
- Persona: AI agent playing one season while hiring/promoting a foreman to extend supervision.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding, trace and line reference |
| committed-artifact | none relied on; the previous run in this folder was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved"/"remaining" list, re-checked |

## Prompt caveat re-check

- `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` is live (`delegation.ts:296-307`) but see FOR-01.
- `MAX_SPEND_AUTHORITY_CENTS` bounds delegated spend (`workforce.ts:68`, used `860-862`; also `withinSpendAuthority` in `delegateWorkOrder`).
- FOR-02 (allowlist/blocklist split) reproduces as FOR-02; `rollInjury` is still private (FOR-03); the Night-helper citation is stale (FOR-04).

## Documents read

- `lat.md/machinery-labor.md`, `lat.md/core-primitives.md`, `lat.md/state-model.md`,
  `lat.md/invariants.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`, `lat.md/finance.md`,
  `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/compliance-trade.md`,
  `lat.md/community-welfare.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tools.md`, `lat.md/glossary.md`, `README.md`/`CHANGELOG.md` labour entries.
- Missing in this checkout: `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`,
  `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
  Recorded as a documentation-availability limitation, not a source finding.

## Source files read

`engine/delegation.ts`, `labor.ts`, `labor-system.ts`, `labour-management.ts`, `crew-morale.ts`,
`worker-performance.ts`, `task-assignments.ts`, `workforce.ts`, `scheduler/index.ts`,
`scheduler/capacity.ts`, `state/invariants-extra.ts`, `state/invariants-community.ts`,
`state/invariants-sensing-marketing-water.ts`, `tools/registry/labor.ts`, `labor-payroll.ts`,
`labor-performance.ts`, `delegation.ts`, `registry-work-order-activation.ts`, `runner/dispatcher.ts`,
`catalog/data/labour/labour.json`.

## Environment limitations

- `lat locate` / `lat search` returned no sections; direct reads were used.
- No EIO was encountered; no path was skipped.

## Method limits

No fixed-seed season was run. Foreman economic viability is reported separately and is not demonstrated.
