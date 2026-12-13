# Stage 4 - Domain growth

Prompt stage 4: trace `activeDomains` and `domainCapabilityMap`; do the
livestock, bee, machinery and land domains and capabilities actually appear?

## What works

`activeDomains` (`src/farmbench/engine/active-domains.ts:11-37`) derives the set
from state presence: `farm` always; `livestock` from a non-empty herd;
`apiary` and `bees` from colonies; `machinery` from the machine list;
`storage` from structures; `manure` from a filed MMP `initialFiledAt`;
`aquaculture` from ponds. `domainCapabilityMap` (`49-108`) reports
`enabled`/`present`/`note` for the enterprise seams, and
`assertDomainCapabilities` (`110-118`) throws when a domain is enabled but its
state is absent.

The projection is consumed for real:

- tool filtering and dispatch: `src/farmbench/tools/registry.ts:967`, `974`;
  `src/farmbench/runner/dispatcher.ts:1188`;
- observation: `src/farmbench/engine/observe.ts:3668-3669`;
- validation: `src/farmbench/engine/facade.ts:220`, `280`, `338`;
- alerts: `src/farmbench/engine/observe-alerts.ts:1723`.

`lat.md/state-model.md:39-45` documents exactly this state-derived contract.

## What the pivot actually changes

- **Bees: grows.** The opening state has `apiary: []`
  (`scenario.ts:785`). `manage_bees` establish appends a colony
  (`registry-livestock-bees.ts:318-345`), so `apiary` and `bees` appear and the
  apiary capability flips to enabled.
- **Livestock: no growth.** The opening state already carries a layer herd
  (`scenario.ts:228-242`, `784`), so `livestock` is active before the pivot and
  buying more head cannot add a domain.
- **Machinery: no growth.** `starting_fleet` is required to have at least one
  entry (`catalog/equipment.ts:170`), `scenario.ts:590` copies it into state,
  and `activeDomains` activates machinery on any machine. Buying a machine
  changes the fleet, not the domain.
- **Land: no domain exists (MP-01).** `buy_land` writes parcels, fields, leases
  and the ledger (`tools/registry/leases.ts:940-1030`) but `activeDomains` and
  `domainCapabilityMap` have no land concept, so the land leg produces zero
  observable domain change.

## What is broken or missing

1. **MP-01 - no land domain.** The prompt's pivot includes land, the
   observation and capability map do not. An agent cannot confirm the land leg
   through the named projection.
2. **MP-03 - `bees` has no capability entry.** `activeDomains` publishes it
   (`active-domains.ts:17`) but `domainCapabilityMap` has no `bees` row
   (`49-108`), so it is a domain outside live validation.
3. **MP-07 - most domains gate nothing.** The only tool-level `prerequisite`
   value in the registry is `livestock` (14 entries, e.g.
   `tools/livestock/livestock.ts:99`; `grep "^\s*prerequisite:"` over
   `src/farmbench/tools`). Non-livestock prerequisites such as `water_system`
   or `milking_parlor` are nested result data, not tool gates
   (`registry-livestock.ts:1291`, `registry/animal-care.ts:417`). So growing
   `apiary`, `bees`, `machinery`, `storage`, `manure` or `aquaculture` changes
   display and the self-consistent capability assertion, but no tool decision -
   exactly the "metric that cannot change a decision" the prompt says to record
   as a finding.
4. **The domain set is not monotonic.** Domains are derived each read, so
   selling the last herd removes `livestock` and hides the livestock-only
   tools mid-season. Growth is not guaranteed by a pivot plan.

## Fix

- Add a `land` domain (owned parcels or owned acres) with a capability row, or
  state in the docs and the prompt's contract that land is core and never
  domain-tracked.
- Add the `bees` capability row.
- If the domain projection is meant to gate tools, attach real prerequisites to
  the enterprise tools (apiary, machinery, manure, aquaculture), or re-scope
  `activeDomains` as a display-only projection and stop describing it as the
  guard for enterprise tools.
