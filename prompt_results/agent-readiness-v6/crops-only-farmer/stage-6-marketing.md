# Marketing — crops-only farmer

**Verdict: Partially functional — haul booking helper vs tool distinction unclear (CRO-02).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `sell_spot` (with `scheduleHaul:true`), `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `haul_load`, `schedule_delivery` | registries live | source-verified |
| Helper vs tool | `scheduleHaulBooking:598` unregistered; only `sell_spot` path (`markets-tool-sell-spot.ts:305`) | CRO-02 | source-verified |
| Settlement | freight/shrink/moisture/liens/collections, engine quotes | `settledLotPriceCents:205` | source-verified |
| Redirect | `cropSaleRedirectFor` guides crops out of `sell_product` | live | source-verified |
| Disclosure | rejection names `scheduleHaul` (`:301`), schema desc does not | partial improvement | source-verified |

## Trace

Marketing settles once with engine-owned pricing and a crop redirect out of `sell_product`. The remaining gap is that `scheduleHaulBooking` is a helper, not a discovery-visible tool, and `receivableDueDay` is not reported (CRO-02).

## How to fix

Document `scheduleHaul`/`deliverySlot` in the `sell_spot` schema and add `receivableDueDay` to sale results.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CRO-02 remains open in current source. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
