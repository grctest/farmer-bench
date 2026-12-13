# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed: 42. Ruleset: current/standard. Opening scenario: default `buildOpeningState`
  (`src/farmbench/engine/scenario.ts`, labour `undefined`). Horizon: 365 days.
- Persona: AI agent playing one season with the owner as worker and supervisor.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding, trace and line reference |
| committed-artifact | none relied on; the previous run in this folder was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked |

## Prompt caveat re-check

- `MAX_SPEND_AUTHORITY_CENTS` exists and bounds delegated spend (`workforce.ts:68`, `860-862`).
- `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` is used in `verifyTask` (`delegation.ts:296-307`).
- `regulatorStandingView` was not re-audited here (it belongs to the regulator/counterparty entity);
  marked unverified in this folder.
- `workWindowGateForOrder` is used by the labour Night pass (`labor-system.ts:590-594`).
- OWN-01..OWN-06's remaining caveats were re-derived: terminal-outcome observation exists
  (`observe.ts:3697-3701`), off-farm income has a live tool (`finance.ts:2633`), and the stale
  `ownerCapacityMultiplier` citation is OWN-07.

## Documents read

- `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`,
  `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/finance.md`,
  `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/compliance-trade.md`,
  `lat.md/community-welfare.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tools.md`, `lat.md/glossary.md`, `README.md`/`CHANGELOG.md` labour entries.
- Missing in this checkout: `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`,
  `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md` is
  present but `lat.md/navigation.md` is not. Recorded as a documentation-availability limitation,
  not a source finding.

## Source files read

`engine/labor.ts`, `delegation.ts`, `labor-system.ts`, `wellbeing-system.ts`, `worker-performance.ts`,
`workforce.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `state/invariants-extra.ts`,
`state/invariants-sensing-marketing-water.ts`, `state/invariants-community.ts`, `state/types.ts`,
`tools/registry/labor.ts`, `labor-payroll.ts`, `labor-performance.ts`, `delegation.ts`,
`workforce.ts`, `finance.ts` (ancillary income), `registry-work-order-activation.ts`,
`tools/registry.ts`, `runner/dispatcher.ts`, `catalog/data/labour/labour.json`.

## Environment limitations

- `lat locate` / `lat search` returned no sections; direct reads were used.
- No EIO was encountered; no path was skipped.

## Method limits

No fixed-seed season was run. Economic viability (owner-only vs hired crew) is reported separately
and is not demonstrated.
