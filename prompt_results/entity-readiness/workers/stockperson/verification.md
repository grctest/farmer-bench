# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed 42, current ruleset (`realism_v1`), canonical `standard` opening, 365-day horizon.
- Persona: an AI agent running herds with a stockperson-specialised hand for one season.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding and trace |
| committed-artifact | none relied on; the previous run was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked |

## Prompt caveat re-check

- Per-role wage bands and the overtime multiplier hold; no stockperson band exists (labour.json:3-24).
- `orderHours = 0` at Night (labor-system.ts:774) - true, but duty hours are not bounded the same way.
- Certification gates exist (`vet_assistant` for vaccinate/preg_check when certifications are supplied).
- `MAX_SPEND_AUTHORITY_CENTS` present (workforce.ts:68); `regulatorStandingView`,
  `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `workWindowGateForOrder` present, not re-audited in depth.

## Documents read

`lat.md/machinery-labor.md`, `scheduler.md`, `simulation.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `livestock.md`, `nutrient-herd-detail.md`, plus
README/CHANGELOG. Other topic pages were not read in full; source was authoritative.
`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and
`navigation.md` are absent in this checkout - a documentation-availability limitation.

## Source files read

`engine/workforce.ts`, `labor.ts`, `labor-system.ts`, `labour-management.ts`,
`task-assignments.ts`, `routine-husbandry.ts`, `herd-work.ts`,
`herd-health-programme.ts`, `livestock-husbandry.ts`, `livestock.ts`, `livestock-tick.ts`,
`livestock-tick-helpers.ts`, `livestock-welfare.ts`, `dairy-operations.ts`,
`scheduler/index.ts`, `scheduler/capacity.ts`, `delegation.ts`, `worker-performance.ts`,
`crew-morale.ts`, `care.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`, `observe.ts`,
`observe-views.ts`, `state/invariants.ts`, `state/invariants-extra.ts`,
`state/foundation-seams.ts`, `state/invariants-foundation.ts`, `state/invariants-livestock.ts`,
`tools/registry/labor.ts`, `labor-payroll.ts`, `labor-performance.ts`, `workforce.ts`,
`delegation.ts`, `animal-care.ts`, `herd-health.ts`, `herd-work.ts`,
`tools/livestock/livestock.ts`, `registry-livestock-parasites.ts`,
`registry-livestock-sales.ts`, `registry-livestock-followups.ts`,
`catalog/data/labour/labour.json`.

## Environment limitations

- No EIO encountered; no path skipped.
- `lat check` not run (batch rules forbid the full check chain).
- No fixed-seed season run; economic viability not demonstrated.

## Method limits

Source-only evidence proves the defects above, not that a dispatcher path succeeds. No
opening-scenario variant was compared.
