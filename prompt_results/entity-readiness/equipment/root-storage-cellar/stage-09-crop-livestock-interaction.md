# Stage 9 — Interaction with crops, livestock and storage

Verdict: **Fully functional.** Stored roots remain graded inventory lots; grade reaches the sale price at the live spot outlet, shrink reaches lot value, and unit gates prevent placing a root lot in a grain bin or double-reporting a sale.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Root lots regrade from cumulative storage loss via live ladder | `src/farmbench/engine/crop-quality.ts:494-500`; `src/farmbench/engine/application-constraints.ts:1376-1394` | source-verified |
| Grade haircuts cover emitted potato/beet grades; unknown grades default safely | `src/farmbench/engine/market-sale-paths.ts:22-44` | source-verified |
| `sell_spot` prices from `settledLotPriceCents` using lot grade and ignores caller price | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:123-135,393-432`; `market-sale-paths.ts:108-182` | source-verified |
| Sale consumes the same lot via `sellSpotLot`/`consumeInventoryQuantity` | `markets-tool-sell-spot.ts:474-486`; `src/farmbench/engine/storage-logistics.ts:339-370` | source-verified |
| Unit mismatch gate prevents grain bin assignment of root lots and vice versa | `src/farmbench/engine/state/invariants.ts:415-419`; `tools/registry/storage.ts:1358-1368,1409-1421` | source-verified |
| `rootAwareSaleRedirect` is defined but has no live caller | `application-constraints.ts:1403-1408` (grep: single occurrence) | source-verified |
| `sell_product` crop redirect is not unit-aware | `src/farmbench/tools/registry/market-sale-redirect.ts:33-45` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `sell_spot` (`markets-tool-sell-spot.ts`, crop/lotId/quantity/scheduleHaul), `sell_direct` (`tools/registry/market-channels.ts:277-279`), `store_root_crop` (`storage.ts:1330`). Caller `priceCents` is rejected with `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:123-135`).
- **Registration / availability predicate.** `marketsToolEntries` and `marketChannelsToolEntries` assembled in `TOOL_REGISTRY`; no state predicate for these outlets.
- **Handler.** Spot handler selects the requested lot, computes grade-adjusted price from engine quote and lot value basis (`:280-432`), then settles the same lot (`:474-486`).
- **Engine mutation.** `sellSpotLot` removes the sold quantity from `state.inventory`; partial draws pro-rate `valueCents` (`storage-logistics.ts:356-369`).
- **Scheduler / Night caller.** Sale is interactive; Night shrink/regrade is covered in stages 3/5.
- **Persisted state + invariants.** `InventoryLotState.grade`, `.storageQuality.storageLossPct`, `.quantity`, `.valueCents`; `assertStateInvariants` re-runs on persisted reads (`engine/facade.ts:187,247,309`).
- **Observation / alert.** `get_storage_status` and the sales slice expose lot grade and value (`observe-views.ts:347-352`); `sell_spot` preflight names delivery/enabling tools (`markets-tool-sell-spot.ts:228-265`).
- **Ledger / NAV settlement.** Sale posts cash and `crop_sales` once; unsold root lots remain in NAV inventory (`scoring.ts:452-460`), so a lot cannot be both sold and in inventory.
- **Exact source symbols.** `engine/market-sale-paths.ts#settledLotPriceCents`, `#GRADE_DISCOUNTS`; `tools/registry/markets-tool-sell-spot.ts` sell-spot handler; `engine/storage-logistics.ts#consumeInventoryQuantity`; `engine/application-constraints.ts#isRootWeightLot`, `#rootAwareSaleRedirect`; `engine/state/invariants.ts#assertStorageAssignments`.

## Gaps

- **RSC-12 (Low):** `rootAwareSaleRedirect` is a published helper with no live caller and `sell_product` still redirects crops generically; cosmetic drift only, since `store_root_crop` and `sell_spot` already enforce unit/grade truth.
- Culled/spoiled roots can be valued as `sample` grade and diverted through generic sale paths; no dedicated feed-ration duplication path was found for root weight units, but no double-credit was identified either.
