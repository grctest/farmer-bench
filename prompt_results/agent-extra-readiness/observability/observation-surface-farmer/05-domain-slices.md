# Stage 5 - Domain slices

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `domains: activeDomains(state)` and `capabilities: domainCapabilityMap(state)`
  are on every observation (observe.ts:4366-4367; active-domains.ts:11-35,
  49-107).
- Domain-specific slices appear when their seams exist: `manureReadiness`,
  `lender`, `valueAdded`, `postharvest`, `transplants`, `protected`, `apiary`,
  `herds`, `sales`, `info`, `flowerEnterprise` (conditional blocks at
  observe.ts:4352-4375, 4663-4676).
- Optional slices are omitted rather than zero-filled, so absence is explicit
  and canonical hashes stay stable.

## What is broken or missing

- `capabilities` has no rows for `bees`, `farm` or `aquaculture`
  (active-domains.ts:49-107), so three active domains are not represented in
  the capability slice.
- There is no `aquaculture`-specific observation slice beyond ponds folded into
  field/enterprise data; a fish-pond operator reads it through the pond tools.
- Renewable/energy domain slices are absent from `activeDomains` (documented
  list), so an energy enterprise is invisible in the domain slice even when
  active.

## Fix

- Add the missing capability rows and either add an `enterpriseDomains` count for
  state-backed domains outside `activeDomains` (energy, protected) or document
  why `activeDomains` is the closed eight.
