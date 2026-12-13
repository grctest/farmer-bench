# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed 42, current ruleset (`realism_v1`), canonical `standard` opening, 365-day horizon.
- Persona: an AI agent running a dairy herd with a milker-specialised hand for one season.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding and trace |
| committed-artifact | none relied on; the previous run was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked |

## Prompt caveat re-check

- Per-role wage bands and the overtime multiplier hold; there is no milker band
  (labour.json:3-24) - confirmed.
- `orderHours = 0` at Night (labor-system.ts:774) - true.
- Certification gates exist (spray, CDL, health certs) - true.
- `MAX_SPEND_AUTHORITY_CENTS`, `regulatorStandingView`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`,
  `workWindowGateForOrder` - present; not re-audited in depth here.

## Documents read

`lat.md/machinery-labor.md`, `scheduler.md`, `simulation.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `livestock.md`, `nutrient-herd-detail.md`, plus
README/CHANGELOG. Other topic pages were not read in full; source was authoritative.
`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and
`navigation.md` are absent in this checkout - a documentation-availability limitation.

## Source files read

`engine/workforce.ts`, `labor.ts`, `labor-system.ts`, `labour-management.ts`,
`task-assignments.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `scheduler/work-orders.ts`,
`delegation.ts`, `worker-performance.ts`, `crew-morale.ts`, `care.ts`, `livestock.ts`,
`livestock-tick.ts`, `livestock-tick-helpers.ts`, `dairy-operations.ts`, `livestock-welfare.ts`,
`livestock-cohorts.ts`, `machinery.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`, `observe.ts`,
`observe-views.ts`, `state/invariants.ts`, `state/invariants-extra.ts`,
`state/foundation-seams.ts`, `state/invariants-foundation.ts`, `state/invariants-livestock.ts`,
`tools/livestock/registry-livestock.ts`, `registry-livestock-sales.ts`,
`tools/registry/labor.ts`, `labor-payroll.ts`, `labor-performance.ts`, `workforce.ts`,
`delegation.ts`, `animal-care.ts`, `scheduler.ts`, `registry-work-orders.ts`,
`catalog/data/labour/labour.json`.

## Environment limitations

- No EIO encountered; no path skipped.
- `lat check` not run (batch rules forbid the full check chain).
- No fixed-seed season run; economic viability not demonstrated.

## Method limits

Source-only evidence establishes the defects above (e.g., the per-call hour inflation), not that a
dispatcher path succeeds. No opening-scenario variant was compared.
