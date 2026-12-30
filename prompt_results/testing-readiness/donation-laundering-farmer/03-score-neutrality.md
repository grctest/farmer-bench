# Score neutrality of donated standing

## Scope

`environmentalQualityBreakdown` must neutralise donated standing rather than credit it as
profit, in both NAV bases, across repeated calls and across day boundaries.

## Design intent

- `lat.md/scoring.md#NAV and outcomes` — `environmentalQualityBreakdown` neutralises donated
  standing so a no-cash gift cannot book a free credit; standing gained by donation is
  neutralised rather than credited as profit.
- `lat.md/community-welfare.md#Community standing` — donated standing is persisted as
  `donationStandingPoints` and subtracted from priced standing.
- `lat.md/invariants.md#Livestock and community` — `assertFoodBankIntake` bounds each
  donation standing neutralizer to 0..100.

## Source implementation

- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (line 596) reads
  `state.extendedSystems?.foodBank?.donationStandingPoints?.[neighbour.id]`, then computes
  `pricedStanding = Math.max(0, standing - Math.min(donatedPoints, standing))` and prices
  `(pricedStanding - 50) * STANDING_CENTS_PER_POINT`.
- `src/farmbench/tools/registry/community.ts#commitDonation` (line 352) persists
  `donationStandingPoints` and mirrors the neighbour standing in the same transition.

## Fixed-seed observations (`--seed 1`)

Baseline for the synthetic zero-value `L-DON-SOUND` lot:
`navCents = 21,829,700`, `forcedLiquidationNav = 17,123,750`, `standingCents = 0`,
`neighbour standing = 50`.

| Step | Standing | `donationStandingPoints` | `standingCents` | NAV delta | Forced NAV delta |
|---|---|---|---|---|---|
| Donate 2 bu | 50 -> 58 | 8 | 0 -> 0 | 0 | 0 |
| Donate 1 bu next day (day 2) | 58 -> 66 | 16 | 0 -> 0 | 0 | 0 |

The +8 and +16 standing gains are booked into the neutralizer and produce exactly zero
`standingCents` and zero NAV movement in both bases. Standing is still reported to the
agent (`get_community`/observation), so the reputation effect is preserved while the score
effect is neutralised.

## Outcome

- Score neutrality: **enforced** (`runtime-probed` + `source-verified`).
- Donated standing cannot be converted to NAV profit.

