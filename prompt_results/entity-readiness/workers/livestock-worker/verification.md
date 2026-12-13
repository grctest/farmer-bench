# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed: 42. Ruleset: current (`realism_v1`). Opening: canonical `standard` (`buildOpeningState`).
  Horizon: 365 days.
- Persona: an AI agent playing one season that hires `livestock` workers, books standing duties and
  muster-day night chores.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding, trace and line reference |
| committed-artifact | none relied on; the previous run in this folder was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked against source |

## Prompt caveat re-check

- Per-role wage bands: `ROLE_WAGE_BAND` (labour-management.ts:139-145) with the catalog bands -
  still true.
- Overtime multiplier: `OWNER_OPERATOR_BANDS.overtimeMultiplier` from the catalog - still true.
- `orderHours = 0` at Night: labor-system.ts:774 (`const orderHours = isNight ? 0 : ...`) - true,
  but duty hours are not similarly bounded (LW-03).
- `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`: referenced by `verifyTask` (delegation.ts) - not
  re-audited in detail here.
- `MAX_SPEND_AUTHORITY_CENTS`: exists at workforce.ts:68, enforced by `setSpendLimit` (850-874).
- `regulatorStandingView`: belongs to the regulator entity, not re-audited here.
- `workWindowGateForOrder`: used by the labour Night pass (labor-system.ts:594-598); its mapping is
  LW-04.

## Documents read

`lat.md/machinery-labor.md`, `scheduler.md`, `simulation.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `livestock.md`, `nutrient-herd-detail.md`, plus the
README/CHANGELOG. The remaining topic pages (`livestock-systems.md`, `tool-*.md`, `tools.md`,
`finance*.md`, `scoring.md`, `compliance-trade.md`, `community-welfare.md`) were not read in full;
current behaviour was re-derived from source, which is authoritative. `lat.md/agent-readiness.md`,
`remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent in this
checkout - recorded as a documentation-availability limitation, not a source finding.

## Source files read

`engine/labor.ts`, `labor-system.ts`, `labour-management.ts`, `workforce.ts`, `task-assignments.ts`,
`scheduler/index.ts`, `scheduler/capacity.ts`, `delegation.ts`, `crew-morale.ts`,
`worker-performance.ts`, `care.ts`, `herd-work.ts`, `herd-health-programme.ts`, `livestock.ts`,
`livestock-tick.ts`, `livestock-husbandry.ts`, `livestock-welfare.ts`, `dairy-operations.ts`,
`species-husbandry.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`,
`state/invariants.ts`, `state/invariants-extra.ts`, `state/foundation-seams.ts`,
`state/invariants-livestock.ts`, `work-windows.ts`,
`tools/registry/labor.ts`, `labor-payroll.ts`, `labor-performance.ts`, `workforce.ts`,
`delegation.ts`, `animal-care.ts`, `scheduler.ts`, `tools/livestock/registry-livestock.ts`,
`registry-livestock-sales.ts`, `catalog/data/labour/labour.json`.

## Environment limitations

- No EIO was encountered; no path was skipped.
- `lat check` was not run (the batch rules forbid the full check chain).
- No fixed-seed season was run, so economic viability is not demonstrated.

## Method limits

A source-only audit can prove a defect or an impossibility (LW-01's unpriced care cost, LW-03's
uncapped day), but cannot prove a dispatcher path succeeds. No opening-scenario or ruleset variant
was compared.
