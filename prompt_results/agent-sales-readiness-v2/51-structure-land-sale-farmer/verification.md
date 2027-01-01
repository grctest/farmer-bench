# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Runtime probes ran with fixed `seed: '1'` through the public dispatcher
(`probes/probe-structure-land.seed1.ts`, output in
`probes/probe-structure-land.seed1.out`).

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller / occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 15 files, 34 occurrences |
| `src/farmbench/tools/registry/structures.ts#structuresToolEntries` | yes | yes | registry |
| `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents` | yes | yes | internal to `sell_structure` |
| `src/farmbench/tools/registry/structures.ts#structureInUse` | yes | yes | internal to `sell_structure` |
| `src/farmbench/tools/registry/leases.ts#sell_land` | yes | yes | registered tool action |
| `src/farmbench/tools/registry/leases.ts#standBlocksLandSale` | yes | yes | `sell_land` invoke |
| `src/farmbench/engine/crop-zone-commit.ts#standingCropOnField` | yes | yes | `standBlocksLandSale`, zone commit |
| `src/farmbench/engine/parcel-transfers.ts#parcelCapitalGainCents` | yes | yes | `leases.ts` sell_land (line ~1337), 3 occurrences |
| `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents` | yes | yes | `leases.ts` buy_land/sell_land, `observe-views.ts`, 8 occurrences |
| `src/farmbench/engine/parcel-transfers.ts#parcelSaleNetCashCents` | yes | yes | `leases.ts` sell_land, `observe-views.ts`, 5 occurrences |
| `src/farmbench/engine/parcel-transfers.ts#parcelCostBasisCents` | yes | yes | `leases.ts` sell_land, `observe-views.ts`, 7 occurrences |
| `src/farmbench/engine/parcel-transfers.ts#revaluedLandQuoteCents` | yes | yes | `leases.ts` buy_land/sell_land, 4 occurrences |
| `src/farmbench/engine/scoring.ts#collectRawSums` | yes | yes (private) | called once from `navCore`, 2 occurrences |
| `src/farmbench/engine/scoring.ts#fieldTileValueCents` | yes | yes (private) | `collectRawSums`, 2 occurrences |
| `src/farmbench/engine/scoring.ts#structureNavBasisCents` | yes | yes (private) | `collectRawSums`, 3 occurrences |
| `src/farmbench/engine/machinery.ts#structureResaleValueAtCondition` | yes | yes | `structures.ts` quote and sale, 5 occurrences |
| `src/farmbench/engine/machinery.ts#auctionSettlement` | yes | yes | structure/machine auction paths, 14 occurrences |
| `src/farmbench/tools/registry/infrastructure.ts#get_structure_status` | yes | yes | registered tool action |
| `src/farmbench/tools/registry/infrastructure.ts#dispose_infrastructure_asset` | yes | yes | registered tool action |

## Dead / zero-caller check

- Every helper named in `lat.md/land-water.md` for this lens has a live caller:
  `parcelCapitalGainCents`, `parcelCapitalGainSignedCents`,
  `parcelClosingCostsCents`, `parcelCostBasisCents`, `parcelSaleQuoteCents`,
  `parcelSaleNetCashCents`, `revaluedLandQuoteCents`,
  `parcelMinimumDownPaymentCents` are all imported by `leases.ts`.
- `collectRawSums`, `fieldTileValueCents` and `structureNavBasisCents` are
  private to `scoring.ts` and called by the NAV fold (no orphan).
- No zero-caller symbol was found in this lens.

## Source files cited

- `src/farmbench/tools/registry/structures.ts`
- `src/farmbench/tools/registry/leases.ts`
- `src/farmbench/tools/registry/infrastructure.ts`
- `src/farmbench/engine/parcel-transfers.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-views-slices.ts`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/infrastructure-assets.ts`
- `src/farmbench/engine/profit-opportunities.ts`
- `src/farmbench/runner/dispatcher.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/finance.md` | yes |

## Probe coverage and gaps

- Ran: orientation, structure sale (quote/commission/transport/NAV), linked
  infrastructure retirement, in-use refusal, unlinked asset disposal, land sale
  (buy → observation → sell, caller-price rejection, closing costs, ledger
  clearing), growing-crop block (plant → block), tile NAV on land sale, 5-day
  persistence loop.
- Not run: full 365-day season tick loop (recorded as F-10 / blocker).

## Implementation verification (2026-12-31)

- `bun test tests/unit/agent-sales-readiness-v2-structure-land-sale-farmer.test.ts` — **8 pass / 0 fail**.
- Covers tile-inclusive land quotes/ledger, observation structure completeness and buyout route, worn-structure enabling tools, revalued parcel quote with mortgage payoff, crop-stand blocking/clearing, and salvage posting for unlinked infrastructure. Full-year probe remains environment-limited.

