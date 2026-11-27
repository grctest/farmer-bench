# Stage 2 — Bunch revenue by grade

**Gate result:** Exposed ✓ (generic sale tools) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (FBE-02).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md#Chains and sale paths`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `settledLotPriceCents` is the caller-proof price authority | `market-sale-paths.ts#settledLotPriceCents:123-208` | source-verified | Effective ✓ (generic) |
| Grade haircuts come from one canonical table | `market-sale-paths.ts#GRADE_DISCOUNTS:46-47`; `grade-discounts.ts#GRADE_DISCOUNTS:19-56` | source-verified | Effective ✓ (generic) |
| Grain settlement ticket is bushel/drying/shrink based | `elevator.ts#buildSettlementTicket:842` | source-verified | Effective (grain only) |
| No florist a/b/c/cull grades | `grade-discounts.ts:19-56` | source-verified | **Effective ✗** (FBE-02) |
| No flower base price per bunch | `markets.ts#BASE_PRICES_CENTS:181`; `catalog/data/crops/` | source-verified | Effective ✗ |
| No flower lot to grade/count | `harvest.ts#harvestToInventory:538-628`; `schemas.ts:43` | source-verified | Reachable ✗ |
| All four outlets exist generically | `markets-tool-sell-spot.ts#sellSpotToolEntries:94`; `market-channels.ts#marketChannelsToolEntries` | source-verified | Exposed ✓ |
| No caller price argument at `sell_spot` | `markets-tool-sell-spot.ts:94-150` | source-verified | Effective ✓ (generic) |

## Full trace

- **Public tool / action + schema.** `sell_spot` at `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries:94`; direct/contract outlets in `market-channels.ts`/`markets-specialty.ts`. No flower crop or lot.
- **Registration / availability predicate.** `registry.ts:714`; sale requires a live lot with resolvable product; no flower lot.
- **Handler.** `spotQuoteForLot` (`markets.ts:598-650`) → `settledLotPriceCents:123`; grade from `effectiveGradeForLot` (`drying.ts:794`); no flower branch.
- **Engine mutation.** Generic sale consumes lot and posts cash/receivable; no flower sale.
- **Scheduler / Night caller.** `tick.ts:26-43` markets slot; `marketing-contracts.ts#settleDueCollections`.
- **Persisted state and invariants.** Lot grade/quantity/cash validated at `state/invariants.ts:102`. No flower lot.
- **Observation / alert.** `SaleableLotObservation` (`observe-views.ts:352-407`) for existing lots only.
- **Ledger / NAV settlement.** `buildSettlementTicket:842`/`postLedgerEntry:141` for grain; no bunch revenue.
- **Exact symbols.** `market-sale-paths.ts:46,123`; `grade-discounts.ts:19`; `markets.ts:181,598`; `elevator.ts:842`; `drying.ts:794`; `markets-tool-sell-spot.ts:94`.

## Defects

FBE-02 (Critical): no florist grade ladder or cents-per-bunch price, so four graded flower sales cannot be valued. The generic no-caller-price guard is verified live but unreachable.
