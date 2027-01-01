# Stage 10 — Seed sets

## What the docs promise

`driverSeedSet` keeps the standard and stress tiers deterministic and separate.

## What the code does

`src/farmbench/runner/lifecycle-drivers.ts#driverSeedSet`:
- validates `count` is a positive safe integer;
- expands `${tier}-001` … `${tier}-200` (padded to 3 digits);
- returns a canonical `fingerprint` over `{ tier, seeds }` and `basis: 'provisional-interim'`.

Probe (`bun /tmp/fbprobes/lifecycle2.ts`):

```
seedset 200 standard-001 standard-200 true a1c4b35568add7bcb4cd4754e78d4b5cd7b39e8fc6df655424a7fdafccf92cd3
seedset 0 threw RangeError driver seed count must be a positive safe integer
```

Repeating `driverSeedSet('standard')` produced the identical fingerprint. Standard seeds use the `standard-` prefix and stress seeds use `stress-`, so the tiers cannot collide.

## Verdict

**Works.** Deterministic, separated, bounded and canonical.

## Fix

None. Keep the seed-set fingerprint in the driver evaluation record as it already is.
