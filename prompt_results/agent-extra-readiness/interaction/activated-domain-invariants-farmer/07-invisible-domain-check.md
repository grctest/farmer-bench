# Stage 7 - Invisible-domain check

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- No real domain is fully invisible: each active domain appears in
  `Observation.domains` (observe.ts:4366), each has at least one Night path or
  hub check (stage 6), and the tools that activate it are registered and
  discoverable.
- `enterpriseCapabilityReport` lists every active domain plus known capability
  domains, including inactive rows (`src/farmbench/engine/active-domains.ts`,
  active-domains.ts:123-152), so absence is representable.

## What is broken or missing

- Partial invisibility:
  - `bees` and `farm`: no capability row (`domainCapabilityMap`,
    active-domains.ts:49-107);
  - `manure`: no profit opportunity, and automation has no manure rule;
  - `aquaculture`: no capability row of its own in the map (the report adds it
    from `activeDomains` when active, but `domainCapabilityMap` has no
    aquaculture entry - active-domains.ts:54-106);
  - `storage`: no dedicated automation rule.
- `enterpriseCapabilityReport` marks a domain "present" when active and it has
  no row (`capability === undefined ? isActive : ...`, active-domains.ts:139-142),
  which reports "present" without evidence - the opposite of the module's own
  documented purpose.

## Fix

- Give every real domain a capability row with concrete `present` evidence, or
  return `present: false` with a "no seam" note for domains without one. Add
  `assertDomainCapabilities` coverage for all rows.
