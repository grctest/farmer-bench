# Stage 6 — Sale

**Gate verdict: functional in source.** Every grain outlet resolves the saleable grade and hard refusals through the same persisted-lot authority, a lot dried on-farm is not billed elevator drying twice, and caller prices are ignored or capped.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Public tools | `settle_elevator` (`src/farmbench/tools/registry/logistics.ts`), `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:123`), specialty/direct channels (`markets-specialty.ts`, `market-channels.ts`) | source-verified |
| Registration/availability | `markets`/`logistics` domains, phase `M/A/E`; `sell_spot` exported through `marketsToolEntries` (`tools/registry/markets.ts:244`) | source-verified |
| Effective grade | `effectiveGradeForLot` (`drying.ts:970`) used by elevator (`logistics.ts:1691`), spot (`markets-tool-sell-spot.ts`), markets (`markets.ts:750`) and specialty (`markets-specialty.ts`) | source-verified |
| Shared settlement price | `settledLotPriceCents` (`market-sale-paths.ts:396`) used by elevator (`logistics.ts:1707`), spot (`markets-tool-sell-spot.ts:583`), specialty (`markets-specialty.ts:1301`) and channels (`market-channels.ts:1078`) | source-verified |
| Severe moisture/grade refusal | `cropQualityRefusal` inside `settledLotPriceCents` (`market-sale-paths.ts:446-471`) and `CROP_QUALITY_REFUSED_CODE` (`market-sale-paths.ts:144-`); `ELEVATOR_REJECTED` from `assertLotSaleable` (`logistics.ts:1435-1445`) | source-verified |
| Lien gate | `lienSaleGuard` (`src/farmbench/engine/lender.ts:815`) in elevator settlement (`logistics.ts:1446-1460`) | source-verified |
| Delivery/haul gate | `NOT_AT_ELEVATOR` requires `haul_load` (`logistics.ts:1461-1498`); receiving queue and `DELIVERY_DEFERRED` (`:1566-1588`) | source-verified |
| Caller price | Elevator echoes caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` as ignored (`logistics.ts:1546-1549`); `spotQuoteForLot` caps a caller price at twice the engine quote (documented in `lat.md/events-markets.md#Markets and prices`) | source-verified |
| Drying-fee parity | `dryingFeePaidCents` credited at elevator settlement (`logistics.ts:1596-1616`) and carried through haul provenance (`crop-haul.ts:590-592`) | source-verified |
| Ticket idempotency | `elevatorSettlementTicketId` replay guard refuses a repeated lot or echoed receipt id before any ledger write (`logistics.ts:1401-1427`) | source-verified |
| Inventory/NAV | Sale removes the lot and posts `cash`/`crop_sales`; `computeNav` prices remaining inventory (`scoring.ts:782`) | source-verified |
| Gate verdict | Functional in source | source-verified |

## Notes

- `ELEVATOR_REJECTED` maps to the enabling tool `manage_storage` (`observe-alerts.ts:3270`), so the recovery path from a wet/suspect lot is `manage_storage action=dry_batch` (or aeration), matching the stage 3/4 tools.
- `sell_spot` reaches parity at the tool layer: `markets-tool-sell-spot.ts` applies the elevator moisture reject (`elevatorMoistureDisposition`, `:458-483`), drying fee and scale shrink (`:484-528`), a state-derived settlement grade cap with mycotoxin risk (`:547-579`), `lienSaleGuard` (`:207`) and `buyerStandingBlock` (`:177,298`). The lower-level engine primitive `sellSpotLot` (`markets.ts:802`) itself only enforces the reserved-quantity, engine-quote and sample-grade caps; callers that skip the tool-layer gates would not get the elevator parity.
- The specialty path shares `settledLotPriceCents` but applies its own contract acceptance gate; the moisture/grade refusal still comes from the shared function, so a caller grade label cannot clear a persisted refusal.
