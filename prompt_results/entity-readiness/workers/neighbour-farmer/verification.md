# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed 42, current ruleset (`realism_v1`), canonical `standard` opening, 365-day horizon.
- Persona: an AI agent managing the Hansen relationship for one season.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding and trace |
| committed-artifact | none relied on; the previous run was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked |

## Prompt caveat re-check

- NF-01/NF-02 (elevator queue public; `communityTermsMultiplier` applied by `trade_with_neighbour`) -
  the queue is public (`unifiedReceivingQueue`) and the multiplier is applied
  (registry/community.ts:171-181, 925-1050). Those older ids are reused as this audit's own ids for
  different findings, so the old ids are noted here as historically resolved.
- Standing authorities named (`lenderStandingTermFactor`, `regulatorStandingView`) - not re-audited here.
- `waterSetbackGate` "live for siting" - it is a readout only (NF-06).

## Documents read

`lat.md/community-welfare.md` was not read in full; `machinery-labor.md`,
`scheduler.md`, `simulation.md`, `core-primitives.md`, `state-model.md`, `invariants.md`,
`livestock.md`, `nutrient-herd-detail.md` and README/CHANGELOG were read. Current behaviour was
re-derived from source, which is authoritative. `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md` and `navigation.md` are absent in this checkout - a
documentation-availability limitation.

## Source files read

`engine/community.ts`, `competitor-arena.ts`, `reputation.ts`, `negotiation.ts`,
`elevator.ts`, `crop-interventions.ts`, `application-constraints.ts`, `sprayer-hygiene.ts`,
`bees.ts`, `task-assignments.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`,
`delegation.ts`, `ledger.ts`, `scoring.ts`, `tick.ts`, `observe.ts`, `observe-views.ts`,
`state/invariants.ts`, `state/invariants-community.ts`, `state/invariants-advanced-systems.ts`,
`tools/registry/community.ts`, `tools/registry/logistics.ts`,
`tools/registry/foundation.ts`, `catalog/community.ts`,
`catalog/data/community/neighbours.json`, `catalog/data/competitors/competitors.json`,
`runner/competitors.ts`.

## Environment limitations

- No EIO encountered; no path skipped.
- `lat check` not run (batch rules forbid the full check chain).
- No fixed-seed season run; economic viability not demonstrated.

## Method limits

Source-only evidence establishes the defects above, not that a dispatcher path succeeds. No
opening-scenario variant was compared.
