# Stage 12 — Unsellable and failed output

**Verdict: Functional (source-side)** — contract gate, refusal matrix, disposal and invariants prevent a rejected lot becoming cash or double-selling.

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `sell_spot` refusal and disposal surface; `contractSaleMode`/`contractSettlementMode`; crop quality refusal code | `engine/market-sale-paths.ts:90-125,760-800`, `engine/timing-curves.ts:1090-1115` | source-verified |
| Reachable | An unsigned sugar-beet lot can still be sold at spot for the 0.8× fallback (not a hard no-sale gate); a signed coop contract pays the full band via the Night contract settlement; a sample-grade lot can always settle at the engine quote | `engine/market-sale-paths.ts:833`, `engine/timing-curves.ts:1067-1115` | source-verified |
| Executed | `settledLotPriceCents` returns `refusal` with a disposal descriptor when `cropQualityRefusal`/`refusalReason`/`UNSELLABLE_CROP`/`NO_CONTRACT` fires; the sale tool returns `payableCents: 0` with `disposal` and does not mutate inventory or cash; `cropQualityRefusal` handles sugar-beet crop rules via the shared matrix | `engine/market-sale-paths.ts:645-800`, `engine/crop-quality.ts#cropQualityRefusal` | source-verified |
| Effective | Frozen/wet clamp and tare/sugar downgrades reduce, never raise, the price (F-02/F-04); `refusedLotDisposal` gives a zero-value disposal path rather than a cash mint; a `sample` lot always settles at the engine quote | `engine/market-sale-paths.ts:780-800`, `engine/food-safety.ts#refusedLotDisposal` | source-verified |
| Observable | Refusal codes (`NO_CONTRACT`, `UNSELLABLE_CROP`, `CROP_QUALITY_REFUSED`) and `enablingTool` are returned in tool data; field status shows `contractSettlement` mode | `engine/market-sale-paths.ts:90-125`, `tools/registry/observability.ts:879-897` | source-verified |
| Settled | `sellSpotLot` rejects on refusal before mutation; `assertStateInvariants` rejects negative/unsafe quantities; a sold lot is decremented once and removed at zero. A double-sale of the same lot is prevented by lot lookup + quantity check | `engine/markets.ts#sellSpotLot:951-1060`, `engine/state/invariants*.ts` | source-verified |
| Repeatable | `refusalReason` persists on the lot so a caller label cannot clear it; `solve`/`dispose` path exists for expired/refused lots | `engine/market-sale-paths.ts#withPersistedRefusalReason:97`, `engine/food-safety.ts` | source-verified |

## Trace notes

- Sugar beet is in `CONTRACT_DISCOUNTED_CROPS` but **not** `CONTRACT_SALE_STRICT_CROPS`, so an unsigned lot settles via the 0.8× spot fallback instead of a hard refusal — consistent with `get_crop_guide`/`get_field_status`.
- There is no specialty programme for sugar beet, so the "rejected at delivery" path is the shared crop-quality refusal, not a specialty-contract cancellation.
- `assertStateInvariants` (tick boundary) + the sale-time guards together prevent a graded/refused lot from being sold twice or becoming cash.
- `deliver_to_coop` rejects `t` lots, so cooperative delivery is only via a signed marketing contract; an unsigned lot relies on the spot fallback.

## Relevant findings

- F-03 (High): the coop/contract outlet does not apply the quality/storage dock, so a low-grade lot can be overpaid through the contract path rather than refused/docked.
