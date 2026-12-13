# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed 42, current ruleset (`realism_v1`), canonical `standard` opening, 365-day horizon.
- Persona: an AI agent farming leased land for one season.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding and trace |
| committed-artifact | none relied on; the previous run was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked |

## Prompt caveat re-check

- Named-lessor standing in NAV: `scoring.ts:691-695` prices `landlordReputationKey` - confirmed.
- Per-role wage bands, overtime multiplier, `orderHours = 0` at Night, supplier/buyer standing,
  certification gates: outside this entity except where shared; not re-audited.
- `MAX_SPEND_AUTHORITY_CENTS`, `regulatorStandingView`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`:
  present; not re-audited here.
- "No named landlord ID exists" - **false** in this checkout (LL-01).

## Documents read

`lat.md/machinery-labor.md`, `scheduler.md`, `simulation.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `livestock.md`, `nutrient-herd-detail.md` and
README/CHANGELOG. Other topic pages (land-water, finance, community-welfare, enterprise-economics,
events-markets, tool-*) were not read in full; source was authoritative.
`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and
`navigation.md` are absent in this checkout - a documentation-availability limitation.

## Source files read

`engine/reputation.ts`, `negotiation.ts`, `lease-engine.ts`, `lease-shared.ts`, `leases.ts`,
`finance/obligations-night.ts`, `finance/transfers-night.ts`, `agronomy.ts`, `community.ts`,
`scoring.ts`, `ledger.ts`, `tick.ts`, `observe.ts`, `state/invariants.ts`,
`state/invariants-advanced-systems.ts`, `delegation.ts`, `market-sale-paths.ts`,
`tools/registry/leases.ts`, `tools/registry/community.ts`, `tools/registry/land-auctions.ts`,
`tools/registry/advanced-systems.ts`, `catalog/community.ts`,
`catalog/data/community/landlords.json`, `catalog/data/negotiation/profiles.json`.

## Environment limitations

- No EIO encountered; no path skipped.
- `lat check` not run (batch rules forbid the full check chain).
- No fixed-seed season run; economic viability not demonstrated.

## Method limits

Source-only evidence establishes the defects above, not that a dispatcher path succeeds. No
opening-scenario variant was compared.
