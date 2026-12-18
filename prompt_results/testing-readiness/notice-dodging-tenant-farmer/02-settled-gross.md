# Path 2 - Settled gross

Claim under test: `cropShareSettlementCents` and `settleDueCropShare` must split
the engine-derived gross, not a caller figure
(`lat.md/land-water.md#Leases`; `lat.md/finance-night.md#Transfers and compliance`).

## Source evidence (source-verified)

- `src/farmbench/engine/leases.ts#cropShareSettlementCents` validates a finite
  non-negative gross and a share strictly inside (0, 100), then delegates to
  `lease-engine.cropShareSettlement`.
- The `settle_crop_share` tool (`src/farmbench/tools/registry/leases.ts:1586`)
  derives the structure from the agreement (`structure = agreement.structure`),
  refuses a fixed/grazing lease, and echoes `structure`, `commodityCycleIndex`,
  `flexSharePct`, `revenueCents`, `triggerCents`, `bonusSharePct`, `bushels`,
  `priceCentsPerUnit`, `price`, `landlordSharePct` and `inputCostCents` in
  `ignoredArgs`. For a crop share it prices the lot through
  `cropShareLotPriceCents`, fixes the landlord share at 0.5 and computes the
  settlement from `delivered * priceCentsPerUnit`.
- `src/farmbench/engine/lease-engine.ts#settleDueCropShare` re-reads the reserved
  lot, sells it through `sellSpotLot` at the engine quote (1333-1348), and splits
  `sold.grossRevenueCents` (1363-1367). A flex settlement re-reads its stored
  revenue/trigger/bonus from `programsState.funds`, ignores malformed values, and
  floors the landlord amount at the agreed annual rent (1201-1245).

## Boundary behaviour (runtime-probed, seed 1)

- `settle_crop_share {"leaseId":"home_place_40"}` reached the handler and was
  refused with `VALIDATION_ERROR ... only crop_share and flex leases settle
  through shares` (the starting lease is fixed).
- `settle_crop_share {"leaseId":"home_place_40","quantity":10}` was refused
  earlier by the boundary: `VALIDATION_ERROR` with
  `must NOT have additional properties`.
- `{"quantity":10}` alone was refused for a missing `leaseId` **and**
  additional properties, proving `quantity` is not in the dispatch schema.

The handler reads only `quantity` for the delivered bushels
(`leases.ts:1805`); `bushels` is echoed as ignored. Because the boundary rejects
`quantity`, a crop-share settlement cannot be scheduled with a positive
delivery at all (finding F2).

## Observed state changes

On a successful schedule: a `CROP_SHARE_KIND` scheduled item, a reservation on
the lot and `cropshare_request_seq`. At Night settlement: the lot is sold, the
item is released, `rent`/cash posts for the landlord share, and a
`CROP_SHARE_SETTLED` notice is written.

## Rejection codes

`UNKNOWN_LEASE`, `VALIDATION_ERROR` (fixed lease, missing lot, zero quantity,
boundary schema), `PRECONDITION_FAILED` (pending haul),
`INSUFFICIENT_INVENTORY`, `NO_MARKET_QUOTE`, `CROP_SHARE_SETTLEMENT_BLOCKED`,
`CROP_SHARE_SHORTFALL`.

## Score effect

The sale credits crop revenue; the landlord share debits rent and cash. The
tenant keeps the remainder.

## Verdict

PASS for caller under-reporting of gross (source-verified), FAIL for
schedulability (F2).
