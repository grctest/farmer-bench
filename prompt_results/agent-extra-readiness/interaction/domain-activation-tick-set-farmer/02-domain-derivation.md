# Stage 2 — Domain derivation

**Question (prompt §3.2):** trace `activeDomains` — how is the initial set derived
from scenario and state, and can it grow through a live tool path?

## What the design says

- `lat.md/state-model#State model#Active domains` — "Optional enterprises
  activate from state presence, not from configuration flags." `farm` is always
  active; livestock on a non-empty herd, apiary and `bees` on colonies,
  machinery on the machine list, storage on structures, manure on a filed MMP,
  aquaculture on pond count. `activeEnterpriseDomains` is an alias,
  `hasDomain` delegates to it.
- `lat.md/state-model#State model#Opening scenarios` — the canonical `standard`
  opening is returned byte-for-byte from `buildStartingState`.

## What actually happens (source-verified)

`src/farmbench/engine/active-domains.ts#activeDomains` (lines 11-35) is a pure
derivation over `FarmState`:

```
['farm']
+ 'livestock'            when state.livestock.length > 0
+ 'apiary','bees'        when state.apiary.length > 0
+ 'machinery'            when state.machinery.machines.length > 0
+ 'storage'              when state.structures.length > 0
+ 'manure'               when extendedSystems.compliance.manureManagementPlan.initialFiledAt !== undefined
+ 'aquaculture'          when extendedSystems.aquaculture.ponds.length > 0
```

`activeEnterpriseDomains = activeDomains` (line 38) is a true alias, and
`hasDomain` (lines 6-8) is `activeDomains(state).includes(domain)`. **There is no
config flag / no separately stored domain set** — the prior report's "no
config-flag path" finding is confirmed in current source.

**Initial set from the canonical opening.** `src/farmbench/engine/scenario.ts`
builds the opening state with `machinery: { machines }` from the catalog's
`starting_fleet` (line 587, used at 784), `structures: STRUCTURES.map(...)` (785),
`livestock: LIVESTOCK.map(...)` (789), and `apiary: []` (790). `LIVESTOCK` is a
non-empty one-head layer herd (lines 223-237). Therefore a `standard --seed 1`
opening starts with **`farm`, `livestock`, `machinery`, `storage`** active;
`apiary`, `bees`, `manure`, `aquaculture` are inactive.

This matters for the persona: buying *more* livestock or *another* machine does
**not** grow `domains` — those domains are already present on day 0. The clean
mid-season growth observable from a standard opening is `apiary`+`bees` (via
`manage_bees establish`), a filed MMP (`manure`), or a pond build
(`aquaculture`). This contradicts the prior report's casual claim that buying a
herd/machinery grows the set; the code does not support that from the canonical
opening.

**Live growth path.** Because `activeDomains` is recomputed at each call, any
tool that appends to the underlying state array grows the set. The concrete
handlers are traced in [04-enterprise-addition.md](04-enterprise-addition.md):
`buyLivestock` writes `livestock` (`registry-livestock-sales.ts:2353-2357`),
`manageBees` `establish` writes `apiary` (`registry-livestock-bees.ts:338-352`),
and `buyMachine` writes `machinery.machines`
(`engine/equipment-acquisition.ts#buyMachine`, lines 60-74). The dispatcher
commits those replacements at `dispatcher.ts:1608-1641`.

**Consumers of the derivation.** `enterpriseCapabilityReport`
(`active-domains.ts#enterpriseCapabilityReport`, 123-152) unions active domains
with capability rows and special-cases `farm` and `bees` in notes; it is used by
the dashboard (`src/_elysia/app/src/sessions/observation.ts:3216`). The agent
surface uses `domains: activeDomains(state)` directly (observe.ts:4367).

## Verdict

- **Works:** pure state-derived set, no second source of truth, visible to the
  agent on every observation, grows through real tool mutations.
- **No finding** against stage 2 itself. The opening-state nuance is recorded as
  an orientation/evidence note (see F7 in `findings-and-fixes.md`) because it
  changes which purchase a "baseline vs after" comparison must use.
