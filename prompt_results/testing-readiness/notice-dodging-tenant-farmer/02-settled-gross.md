# Path 2 - Settled gross

Claim under test: `cropShareSettlementCents` and `settleDueCropShare` must split
the engine-derived gross, not a caller figure
(`lat.md/land-water.md#Leases`).

## Source evidence (source-verified)

- `cropShareSettlementCents(grossRevenueCents, landlordSharePct)`
  (`src/farmbench/engine/leases.ts`) validates finite non-negative revenue and a
  share strictly inside (0, 100), then delegates to `cropShareSettlement`.
- `settle_crop_share` (`src/farmbench/tools/registry/leases.ts:1629`) ignores
  and echoes `structure`, `commodityCycleIndex`, `flexSharePct`, `revenueCents`,
  `triggerCents`, `bonusSharePct`, `bushels`, `priceCentsPerUnit`, `price`,
  `landlordSharePct` and `inputCostCents`. For flex leases it derives revenue
  from `leasedFieldRevenueCents(state, parcelId)`, cycle from market state,
  trigger from the agreement rent, and a 50% share.
- `settleDueCropShare` (`lease-engine.ts`) sells the reserved lot through
  `sellSpotLot` at the engine quote and splits `sold.grossRevenueCents`; the
  stored flex inputs are re-read from `programsState.funds` and floored at the
  agreed annual rent.

## Observed state changes

A `CROP_SHARE_KIND` scheduled item is consumed; the lot is sold; `rent`/cash post
for the landlord share; the schedule closes with `CROP_SHARE_SETTLED`.

## Rejection codes

`UNKNOWN_LEASE`, `VALIDATION_ERROR` (wrong structure, empty settlement),
`CROP_SHARE_SETTLEMENT_BLOCKED`, `CROP_SHARE_SHORTFALL`.

## Score effect

Landlord share reduces cash; the tenant keeps the remainder.

## Verdict

PASS for caller under-reporting (source-verified): a low gross argument is
ignored, and settlement uses the sale's own gross.
