# Public sale

Call the honey sale tool; confirm the engine-derived quote is used and caller prices rejected.

## Call path

- The public tool is `sell_product` ([`markets.ts:1372`](/workspace/farmer-bench/src/farmbench/tools/registry/markets.ts:1372)); it normalizes aliases to `product` and delegates to `sellLivestockProduct` ([`markets.ts:1535-1540`](/workspace/farmer-bench/src/farmbench/tools/registry/markets.ts:1535)).
- `sellLivestockProduct` ([`registry-livestock-sales.ts:485`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:485)) refuses any `PRODUCT_PRICE_ARGS` key with `INVALID_SALE` ("product price is catalog-controlled", [`registry-livestock-sales.ts:518-530`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:518)).
- The base is `livestockProductBaseQuoteCents(product)` from the catalog (`honey_extracted` 500c/lb); the caller cannot pass a price. `honeyGrade`, `buyerStanding`, `deliveredContracts`, `missedContracts`, `residueViolations`, `yearsTrading` are echoed in `ignoredCallerArgs` ([`registry-livestock-sales.ts:489-518`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:489)).
- `sell_product` also deducts `spotSaleFrictionCents` after the sale (`frictionCents` in the response, e.g. 255c on a 102,000c honey sale).

## Probe (seed 1)

| Case | Result |
|---|---|
| Caller price `priceCentsPerUnit: 999` | `INVALID_SALE`, `reason: product price is catalog-controlled`, cash 0 |
| Caller `honeyGrade: 'A', buyerStanding: 'preferred'` on a C lot | OK at the C price (360c/lb); `ignoredCallerArgs: ['honeyGrade','buyerStanding']` |
| Normal grade-A traceable lot, 100 lb | OK, 500c/lb, revenue 50,000c, friction 125c, cash delta 49,875c |
| Harvested lot with no origin | **`TRACEABILITY_INCOMPLETE`**, cash 0 (see below) |
| 100 lb honey via `channel: 'auction'` outside nectar season | `VALIDATION_ERROR`; inside season allowed; `spot` allowed always |

## Blocking defect: harvested honey is refused

`harvestApiaryHoney` stores the lot without lineage ([`registry-apiary-harvest.ts:350-367`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-harvest.ts:350)); the sale's residue-tested-product lineage check ([`registry-livestock-sales.ts:851-864`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:851)) catches it and returns `TRACEABILITY_INCOMPLETE` with `enablingTool: 'manage_livestock action:inspect'` — an enabling tool that cannot create an origin. Probe `blockedNoOrigin` confirms a fresh seed-1 establish → harvest → `sell_product` sequence settles nothing.

## Other observations

- Honey `channel` does not change price or cap: `spot`, `auction` and `processor` all share the band premium/cap. `auction` only checks the catalog nectar season (`registry-livestock-sales.ts:641-677`); `processor` only schedules a pickup. The docs' "seasonal auction channel" therefore has no economic edge beyond access.
- `sell_product` description says caller prices are ignored; the implementation returns `INVALID_SALE` rather than ignoring, which is fine but the docs should say "refused".
- The sale response includes `buyerStandingPremiumPct`, `honeyBuyerPriceMultiplier` and `honeyGradeMultiplier`, so a probe can verify the composition, but nothing in the response names the room (`band` is only shown on refusal).

## Fix

- Fix the lineage blocker in `harvestApiaryHoney` (stamp an apiary origin) so `sell_product` can accept the lot, and change the `TRACEABILITY_INCOMPLETE` enabling tool to a route that can actually add provenance.
- Include `buyerBand` and `channelCapacityLb` in the successful sale response so an agent can confirm which band and cap settled.
- Document whether `auction` is a distinct channel (with its own terms) or just a seasonal validation gate.
