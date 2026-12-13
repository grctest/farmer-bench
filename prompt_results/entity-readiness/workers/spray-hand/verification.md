# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed 42, current ruleset (`realism_v1`), canonical `standard` opening, 365-day horizon.
- Persona: an AI agent hiring and directing a spray hand for one season.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding and trace |
| committed-artifact | none relied on; the previous run was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked |

## Prompt caveat re-check

- `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` gate assignment - true
  (scheduler/index.ts:195-203, 373-382; registry-work-order-activation.ts:322-390).
- Strict mode hard-blocks wind/rain - true (`STRICT_POLICY_LABEL_REASONS`,
  application-constraints.ts:174-186).
- Drift is a typed decision with unit conversion - true (`sprayDriftDecision`,
  `DRIFT_MIN_WIND_MS`, `MPH_PER_MS`, application-constraints.ts:22-70).
- `windTowardSensitiveFromBearing` / `applicationConditionsFromGeometry` - present (71-100).
- Documentation-drift item: the prompt cites `src/farmbench/engine/labor-management.ts` (American
  spelling) as non-existent; the live module is `labour-management.ts` and is the single hiring
  authority (`hireWorker`, `hireMarketCandidate`, `trainWorker`, `ROLE_WAGE_BAND`).

## Documents read

`lat.md/machinery-labor.md`, `scheduler.md`, `simulation.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `livestock.md` (shared labour section), plus README/CHANGELOG.
Other topic pages were not read in full; source was authoritative. `agent-readiness.md`,
`remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent in this
checkout - a documentation-availability limitation.

## Source files read

`engine/application-constraints.ts`, `sprayer-hygiene.ts`, `labour-compliance.ts`, `community.ts`,
`safety-system.ts`, `safety.ts`, `calibration.ts`, `crop-operations.ts`, `crop-interventions.ts`,
`crop-completion-harvest.ts`, `task-assignments.ts`, `workforce.ts`, `labor.ts`,
`labor-system.ts`, `labour-management.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`,
`delegation.ts`, `worker-performance.ts`, `crew-morale.ts`, `bees.ts`, `apiary-gates.ts`,
`tick.ts`, `ledger.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`, `state/invariants.ts`,
`state/invariants-extra.ts`, `state/invariants-foundation.ts`,
`tools/work-order-planning.ts`, `tools/work-order-label-checks.ts`,
`tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`,
`tools/registry/labor.ts`, `labor-payroll.ts`, `labor-performance.ts`, `workforce.ts`,
`tools/registry/field-work.ts`, `catalog/data/labour/labour.json`.

## Environment limitations

- No EIO encountered; no path skipped.
- `lat check` not run (batch rules forbid the full check chain).
- No fixed-seed season run; economic viability not demonstrated.

## Method limits

Source-only evidence establishes the defects above, not that a dispatcher path succeeds. No
opening-scenario variant was compared.
