# 07 — Invisible-domain check

_Stage 7: flag any active domain that is stored in state but has no validator, no opportunity
or no night effect._

## Method

For each domain that `activeDomains` can return (`farm`, `livestock`, `apiary`, `bees`,
`machinery`, `storage`, `manure`, `aquaculture`) check three seams:

1. **validator** — a fail-fast check in `assertStateInvariants` (probe 02 corruption test);
2. **opportunity** — an entry in `PROFIT_OPPORTUNITIES` that becomes visible in
   `visibleProfitOpportunities` (probe 01);
3. **night effect** — a Night-tick mutation source (probe 03 deltas + source).

## Result

| Domain | Validator | Opportunity | Night effect | Invisible? |
|---|---|---|---|---|
| farm | yes | yes (`crop`) | yes | no |
| livestock | yes | yes | yes | no |
| apiary | yes | yes (`bees`) | yes | no |
| bees | yes | yes (`bees`) | yes | no |
| machinery | yes | **not surfaced** (`bootstrap_machine` at 8) | yes | **partially** |
| storage | yes | yes (`storage`, `sell_structure`) | yes | no |
| **manure** | yes | **none** | yes | **yes — opportunity-invisible** |
| aquaculture | yes | `pond` exists but does not surface post-activation | yes | **partially** |

## Concrete flags

- **`manure` is stored, validated and Night-active but has no opportunity lever.** No
  `PROFIT_OPPORTUNITIES` row, no `case 'manure'` in `opportunityAvailable` or
  `opportunityRelevance`. An agent that files an MMP and registers a facility gets no lever
  pointing at `manage_manure`. This is the clearest "stored but invisible" seam on the live
  path. (Finding F1.)
- **`aquaculture`'s lever exists but is hidden by the observation slice.** `pond` is present in
  `visibleProfitOpportunities` (relevance 25) yet cut from the 8-slot observation slice; it is
  reachable only via `get_profit_levers`. (Finding F2.)
- **`machinery`'s lever never surfaces.** Only `bootstrap_machine` at relevance 8, always
  outside the top-8 slice. The agent still sees machinery in the fleet views and tools, but
  no opportunity entry ever advertises "buy a machine". (Finding F4.)
- **No domain is validator-invisible** (all 8 fail fast in probe 02).
- **No domain is night-invisible** (all 8 have a live Night pass; probe 03 observed state
  deltas for livestock, apiary and manure on one Night tick, while farm's `irrigation_timer`
  rule executed; machinery, storage and aquaculture need an input — used machine, stored lot,
  stocked pond — before their Night pass mutates anything).

## Detecting this from the live status view

- `get_observation.domains` tells the agent which domains are active, but nothing in
  `get_observation` or `get_automation_status` reports which of the three seams (validator,
  opportunity, night) exist per domain. `domainCoverageView`
  (`src/_elysia/app/src/sessions/observation.ts:5152`) computes exactly this join but is
  dashboard-only. So the invisible-domain condition cannot be detected by the agent at all.
  (Finding F3.)

## Recommended fixes

1. Add the missing manure lever (F1) — see
   [04-opportunity-coverage.md](04-opportunity-coverage.md#how-to-fix).
2. Raise aquaculture and machinery lever relevance or reserve a per-active-domain observation
   slot (F2, F4).
3. Publish a compact per-domain coverage block on the observation (F3).
