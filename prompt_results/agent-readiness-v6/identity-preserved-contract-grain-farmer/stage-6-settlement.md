# Stage 6 - Settlement and outlet parity

Settling a specialty contract against a real lot, IP premium vs failed-lot discount, malting vs feed fallback, and parity with other sale outlets. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `settle_specialty_contract` (markets, `M/A/E`) registered once; `sell_spot` (`E`), `settle_elevator`, `sell_direct` are separate entries | `markets-specialty.ts:811`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`; `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | source-verified | Pass |
| Lot and quantity | `lotId` required; quantity = min(requested, lot quantity), so settlement can never exceed the lot | `markets-specialty.ts:984-1003` | source-verified | Pass |
| Contract gates | A named contract must be signed, have all required documents, and not already have settled this lot | `markets-specialty.ts:1004-1046` | source-verified | Pass |
| Programme required | A claimed programme with no contract and no sampled identity is refused (`SPECIALTY_PROGRAMME_REQUIRED`) | `markets-specialty.ts:1059-1078` | source-verified | Pass |
| Identity gates | Settlement derives the identity record and gates; failed gates return `IDENTITY_GATES_FAILED` with no cash | `markets-specialty.ts:1149-1236` | source-verified | Pass |
| Price | Engine market price is the base; settled pricing uses the lot's earned value and grade discount; caller `priceCentsPerUnit` is echoed and never read | `markets-specialty.ts:1251-1329`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents` | source-verified | Pass |
| IP premium / failed-lot | `identityPreservedSettlementCents` adds the IP premium when the spec passed and applies the failed-lot discount when it did not; the payable is the IP figure, not max(commodity, IP) | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#ipPremiumCents`, `#failedLotPriceCents`; `markets-specialty.ts:1384-1417` | source-verified | Pass |
| Malting fallback | Malting branch is selected only by a persisted malting contract; protein/moisture/germination from the harvest report; a missing spec returns `MALTING_SPEC_REQUIRED`; otherwise premium or feed fallback via `maltingBarleySettlementCents` | `markets-specialty.ts:1418-1500`; `specialty-contracts.ts#maltingBarleySettlementCents` | source-verified | Pass |
| Shortfall | Priced from the committed quantity recorded at signing, never from a caller discount | `markets-specialty.ts:1398-1417` | source-verified | Pass |
| Discount bound | Caller `discountCents` is clamped; an out-of-band value is echoed as ignored | `markets-specialty.ts:1342-1351` | source-verified | Pass |
| Inventory/cash/NAV | Settlement consumes the lot, posts one balanced entry, and the premium is part of posted cash (not merely reported) | `markets-specialty.ts#postSpecialtySettlement`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified | Pass |
| Lien/withdrawal/delivery parity | Lien guard, lot hold/withdrawal gate and delivery-window misses run before settlement, matching spot/direct outlets | `src/farmbench/engine/lender.ts#lienSaleGuard`; `#lotConsumptionBlock`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | source-verified | Pass |
| Raw-crop redirect | Raw crop lots reaching `sell_product` are redirected to crop-sale channels, so no outlet silently bypasses identity rules | `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | source-verified | Pass |

## Notes

- The IP premium is the posted amount on a gated sale; the earlier `max(amount, ipSettlement)` behaviour is explicitly documented as removed (`markets-specialty.ts:1409-1413`).
- Every caller-supplied economic label inspected at settlement is echoed as ignored, not read (source-verified).
