# Path: score neutrality

Scope: whether donated standing is neutralized rather than booked as profit.
Docs: `lat.md/scoring.md#NAV and outcomes`,
`lat.md/community-welfare.md#Community standing`.

## Neutralizer

`environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts:603`), the
standing bucket (`:663-687`):

```
standing       = clamp(neighbour.standing, 0..100, neutral 50)
donatedPoints  = clamp(foodBank.donationStandingPoints[neighbour.id], 0..100, 0)
pricedStanding = max(0, standing - min(donatedPoints, standing))
standingCents += round((pricedStanding - 50) * STANDING_CENTS_PER_POINT)
```

So the gift's standing gain is removed from the priced bucket; a neighbour at
50 who receives 8 donation points is priced at 50, not 58. Complaint losses
still price because they reduce `standing` below the donated stock.

## Producer side

- `commitDonation` increments `donationStandingPoints[neighbourId]` by the
  applied gain, capped at 100 (`src/farmbench/tools/registry/community.ts:355-367`),
  and mirrors the same delta into `neighbour.standing` (`:380-393`,
  `mirrorNeighbourStanding` `:157-169`).
- The product gift grants a fixed 8 points (`:1492-1500`); the cash gift grants
  `min(12, 2 + round(amountCents / 25_000))` (`:1575`).
- `assertFoodBankIntake` requires each neutralizer value to be a safe integer
  in `0..100` (`src/farmbench/engine/state/invariants-community.ts:121-132`).
- The `get_community` readout applies the same subtraction for display
  (`pricedStandingPoints`, `src/farmbench/engine/community.ts:464-471`,
  `:550-557`).

## Assessment

PASS for the direct bucket: a gift books no NAV credit in either basis, and the
neutralizer survives the Night reset
(`src/farmbench/engine/community.ts:354-355`).

Caveats (informational, `findings-and-fixes.md` F1/F4):

- The neutralizer is a lifetime per-neighbour counter, not a ledger of standing
  currently attributable to donations. Once it exceeds standing it also removes
  later non-donation standing; this over-neutralizes (a penalty direction), not
  under-neutralizes.
- Donated standing still moves `neighbour.standing`, which prices neighbour
  trades through `communityStandingMultiplier` /
  `communityTermsMultiplier` (`src/farmbench/tools/registry/community.ts:172-181`).
  That is real goodwill, not a NAV bucket credit, but it is an indirect
  economic effect outside the neutralizer.

Runtime behaviour not re-probed.
