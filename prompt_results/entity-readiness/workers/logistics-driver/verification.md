# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed 42, current ruleset (`realism_v1`), canonical `standard` opening, 365-day horizon.
- Persona: an AI agent hiring logistics drivers to move grain from bin to buyer.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding and trace |
| committed-artifact | none relied on; the previous run was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked |

## Prompt caveat re-check

- Per-role wage bands: `ROLE_WAGE_BAND` (labour-management.ts:139-145) - true.
- Overtime multiplier: catalog `owner_operator.overtime_multiplier` - true.
- `orderHours = 0` at Night: labor-system.ts:774 - true.
- Certification gates: spray certs and the CDL gate exist - true, but the CDL branch is
  unreachable (LOG-02).
- `MAX_SPEND_AUTHORITY_CENTS`: workforce.ts:68 - present.
- `regulatorStandingView`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`: not re-audited here.
- `workWindowGateForOrder`: used by the labour Night pass (labor-system.ts:590-598).

## Documents read

`lat.md/machinery-labor.md`, `scheduler.md`, `simulation.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `livestock.md`, `nutrient-herd-detail.md` (the last two for the
shared labour/herd section), plus the README/CHANGELOG. The remaining topic pages
(`crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `land-water.md`,
`spatial-realism.md`, `compliance-trade.md`, `finance*.md`, `tool-*.md`, `tools.md`,
`catalog-domains.md`, `glossary.md`) were not read in full; current behaviour was re-derived from
source, which is authoritative. `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md` and `navigation.md` are absent in this checkout - a
documentation-availability limitation, not a source finding.

## Source files read

`engine/labor.ts`, `labor-system.ts`, `labour-management.ts`, `workforce.ts`, `task-assignments.ts`,
`scheduler/index.ts`, `scheduler/capacity.ts`, `safety.ts`, `calibrated-livestock.ts`,
`crop-haul.ts`, `elevator.ts`, `machinery.ts`, `machinery-system.ts`, `storage-logistics.ts`,
`delegation.ts`, `worker-performance.ts`, `crew-morale.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`,
`observe.ts`, `observe-views.ts`, `state/invariants.ts`, `state/invariants-foundation.ts`,
`state/foundation-seams.ts`, `tools/registry/labor.ts`, `labor-payroll.ts`,
`labor-performance.ts`, `workforce.ts`, `delegation.ts`, `logistics.ts`,
`markets-tool-sell-spot.ts`, `registry-work-orders.ts`, `registry-work-order-activation.ts`,
`catalog/data/labour/labour.json`, `catalog/data/equipment.json`, `core/units.ts`.

## Environment limitations

- No EIO encountered; no path skipped.
- `lat check` not run (batch rules forbid the full check chain).
- No fixed-seed season run; economic viability not demonstrated.

## Method limits

Source-only evidence proves defects and impossibilities (LOG-01's wrong test weight, LOG-02's
unreachable CDL), not that a dispatcher path succeeds. No opening-scenario variant was compared.
