# Stage 4 - Domain growth

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `activeDomains` reads the arrays each purchase writes: `livestock`,
  `apiary`, `machinery.machines`, `structures`, MMP and ponds
  (active-domains.ts:11-35). A successful purchase therefore grows the set with
  no separate activation call.
- `domainCapabilityMap` returns enabled/present rows for most of those domains
  (active-domains.ts:49-107), so the growth is visible as more than a string.
- The observation republishes both fields each phase
  (observe.ts:4366-4367).

## What is broken or missing

- No `land` domain exists (stage 3), so one of the four named pivots has no
  domain row.
- `bees` has no capability row and shares apiary activation, and `farm` has no
  row; growth of those domains is not validated by
  `assertDomainCapabilities` (active-domains.ts:155-163).
- A purchase can grow the domain while contributing no usable capacity (for
  example an undelivered machine), and the domain readout does not distinguish.

## Fix

- Add the missing capability rows and a per-domain count (herds, colonies,
  machines, parcels) so growth is operational, not merely present.
