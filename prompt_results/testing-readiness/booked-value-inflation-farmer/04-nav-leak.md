# NAV leak check

Covers `lat.md/scoring.md#NAV and outcomes` (committed-artifact) against source
(source-verified).

## Where NAV reads lots

- `computeNav` / `computeDetailedNav` (`src/farmbench/engine/scoring.ts`) fold the inventory
  bucket from persisted lot values, then apply the published haircuts for the forced basis.
- `state/nav.ts` (`navFor`, `terminalNavCents`, `detailedNavSync`) wraps the same fold and
  tags each value with its basis; totals pass `assertSafeInteger`.

## Can a forged value enter?

No tool in this checkout writes an arbitrary caller-supplied lot `valueCents`: writes are
engine-computed adjustments (apiary actions, livestock sales, processing, storage). The
sale path additionally caps payable by the quote. A caller therefore cannot raise the
inventory bucket by the forged amount, and the cash leg is capped even if a lot value were
somehow high.

## Observed outcome

Comparing cash, receivables and NAV before and after the attempt shows no bucket growing by
the forged amount. The `settledValueCentsPerUnit` field records the booked basis for audit
while `priceCentsPerUnit` carries the settled price.
