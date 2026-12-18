# Findings and fixes

Severity: **High** = blocks real value or lets a documented gate/penalty be escaped; **Medium** = reachable but wrong, inconsistent or unobservable; **Low** = provenance/evidence/calibration debt.

## Summary

| ID | Sev | One line |
|----|-----|----------|
| F1 | High | Processed-lot welfare snapshot honoured only for `meat-chicken`; band vanishes after herd removal |
| F2 | High | Processor welfare floor not applied on `sell_product` processor pickup |
| F3 | Medium | Product welfare uses species average, not the lot's source herd |
| F4 | Medium | `cull_livestock` settles with no welfare band |
| F5 | Medium | Alternate milk `outlet` argument unreachable from any tool schema |
| F7 | Medium | Pre-sale cull quote/readout omits procedure + welfare multipliers used at settlement |
| F8 | Low | 65/50 thresholds not published on the tool surface |
| F9 | Low | `livestockWelfare` alias exported with no caller |
| F10 | Low | Below-50 discount is shallow near the floor |
| F11 | Medium | `sell_product` hidden after the last herd even while product lots remain |

**Verdict:** the welfare-to-price tree is live (not the suspected dead seam), but the band is not applied uniformly. Highest-value fixes: F1, F2, F3.

---

## F1 (High) - the processed-lot welfare snapshot is only honoured for `meat-chicken`

**Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, lines 1045-1073.

**Observed:** the code comment states the carried processing-time welfare score is the authority for a processed lot "so a low-welfare batch cannot regain the premium simply by being processed before sale", but `processedWelfareScores` is populated only when `productId === 'meat-chicken'` (1048-1055). For every other livestock product, `welfareScore` is `null` when no live herd of the species remains, so `welfareMultiplier` is 1.

**Evidence:**
- `process_livestock` writes `processingQuality.welfareScore` on every lot (`src/farmbench/tools/registry/animal-care.ts:1403-1410`), typed at `src/farmbench/engine/state/storage-state.ts:172`.
- Probe P4 (seed 1): spent-hens, 1 head with herd alive -> `welfareScore 80`, `welfareMultiplier 1.034`, revenue 155c; after processing the remaining herd -> 60 head for 9000c = 150c/head (multiplier 1.0; 1.034 would be 9306c).

**Why it matters:** a low-welfare batch can escape the penalty (and a high-welfare batch loses its premium) by being processed before sale. It also makes the `meat-chicken` exception the only working instance of a documented rule.

**Fix:** replace the `productId === 'meat-chicken'` condition with a read over all sold lots:

```ts
const processedWelfareScores = lots.flatMap((lot) =>
  lot.processingQuality === undefined ? [] : [lot.processingQuality.welfareScore],
);
```

and use `Math.min(...)` (worst lot) when no live source herd remains. Prefer `lineageHerds` over `welfareHerds` when lineage is complete (see F3).

---

## F2 (High) - the processor welfare floor is bypassed by `sell_product` processor pickup

**Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, pickup branch 1389-1455 and receivable posting 1487-1497.

**Observed:** when `schedulePickup` is true (or `channel === 'processor'`), a matching cull product removes live head and books a processor receivable after only `livestockSaleGate`. That gate has no welfare check (`src/farmbench/engine/livestock-sale-gate.ts:74-88`, 471-755). `processorDeliveryAcceptance` is never imported by this file. The other processor doors do enforce the floor: `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1750-1777`) and `processor_delivery` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:676-691`).

**Evidence:** caller chain `sell_product` (`markets.ts:1077`) -> `sellLivestockProduct` -> `livestockSaleGate` (no welfare) -> `processorPickupFromSale` / `removeHeadAndValue` -> `postLedgerEntry(receivables)`. Docs: `lat.md/livestock-systems.md#Movement, processing, and reportables` says "Processor acceptance requires welfare score 50".

**Why it matters:** the documented universal processor minimum is not universal. A herd below 50 can still deliver head and collect a processor receivable whenever a matching cull-product lot exists.

**Fix:** call `processorDeliveryAcceptance` in the pickup branch with `welfareScore: herdWelfare(state, herd).score`, the weight bounds and the slot ledger, and return `DELIVERY_REJECTED` with its reasons when not accepted. Alternatively, route pickup scheduling through `send_to_processing`.

---

## F3 (Medium) - product welfare prices the species average, not the lot's source herd

**Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, 702-705 and 1056-1073.

**Observed:** `welfareHerds` is every herd of the product's species and the score is a head-weighted average. The function already resolves the lot lineage into `lineageHerds` (741-749) and uses it for the sale gate (750-755). The egg housing premium is source-herd-aware (`eggSourceHerd`, 722-740) while the welfare multiplier on the same sale is not.

**Why it matters:** with two herds of one species, a sick herd drags the premium on a healthy herd's lot (or subsidizes a sick herd's lot). The lot lineage needed to do it right is already computed.

**Fix:** when `lineageHerds` is non-empty, compute `welfareScore` over `lineageHerds`; keep the species average only for lots with incomplete lineage, and publish `welfareBasis: 'lot-source' | 'species-average'` in the sale result.

---

## F4 (Medium) - `cull_livestock` settles with no welfare band

**Where:** `src/farmbench/tools/registry/animal-care.ts#cull_livestock`, 1047-1052 and 1084-1086.

**Observed:** it passes `welfareScore` to `transportWelfare`, but `transportWelfare` (`src/farmbench/engine/livestock-welfare.ts:328-374`) uses it only for `welfareDelta`; `payoutMultiplier` depends on condition, shrink and mortality (354-366). No `welfarePremiumMultiplier` call exists in `cull_livestock`.

**Evidence:** probe P8 (seed 1, H-001, 1 head): `cull_livestock` -> `priceCentsPerHead 120`, `payoutCents 116`; `manage_livestock action:sell` -> `priceCentsPerHead 124` (= round(120 x 1.034)), `netRevenueCents 118`. Same base, different band treatment. Docs: `lat.md/livestock-systems.md#Movement, processing, and reportables` ("non-processor live and cull outlets can settle below that score with a welfare discount").

**Fix:** multiply the cull payout by `welfarePremiumMultiplier(herdWelfare(state, herd).score)` and publish `welfareScore`/`welfareMultiplier` in the result.

---

## F5 (Medium) - alternate milk outlets are declared but unreachable

**Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:915` reads `outlet` and branches on `MILK_ALTERNATE_OUTLETS` (`src/farmbench/engine/dairy-operations.ts:841-848`), but no tool schema declares `outlet`.

**Evidence:** `src/farmbench/tools/input-schema-fallbacks.json` `sell_product` keys contain no `outlet`; neither does `TOOL_ARG_KEYS_BY_NAME`, `COMMON_TOOL_ARG_KEYS`, `V3_HANDLER_ARG_KEYS` or `V6_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`. `sell_product` has no hand-written `inputSchema` (`markets.ts:912-918`), so it uses the generated fallback. The six outlets (`donation`, `feed_diversion`, `custom_slaughter`, `insurance`, `salvage`, `collateral`) also share `milkOutletBlock` (`dairy-operations.ts:901`), which no other tool calls.

**Fix:** add a hand-written `sell_product` schema via `schemaWithExtraArgs` (`src/farmbench/tools/registry/schema-extras.ts`) declaring `outlet` as an enum of `processor` + `MILK_ALTERNATE_OUTLETS`, or add the key to the generated table, and add a schema/handler parity check.

---

## F7 (Medium) - pre-sale cull quotes omit the multipliers settlement applies

**Where:**
- `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (2587-2622): procedure multiplier only, no welfare.
- `src/farmbench/tools/registry/quotes.ts#get_cull_quote` (424-482): does not call `cullQuoteForHerd`; uses default species weight/price and a caller `cullClass`, ignoring persisted herd state.
- `src/farmbench/engine/observe-views.ts` `culls` slice (1554-1587): publishes `readQuoteCentsPerHead` without procedure or welfare multipliers.

**Evidence:** settlement in `sellLivestock` applies both (`registry-livestock.ts:2794-2801`); the probe P8 shows the welfare term alone is 3.4% at the opening score.

**Why it matters:** the agent's pre-sale number can be off by up to ~11% (0.97 x 0.9 to 1.03 x 1.08), and `get_cull_quote`'s description claims state-derived weight/condition while it ignores the herd.

**Fix:** export one `cullSettlementQuote(state, herd, context, animalIds)` that returns class, months late, procedure multiplier, welfare multiplier and final cents; use it in `sellLivestock`, `get_cull_quote` and the observation slice.

---

## F8 (Low) - the 65/50 thresholds are not published on the tool surface

**Where:** `src/farmbench/engine/livestock-welfare.ts:24` (`WELFARE_PREMIUM_FLOOR`) and `:21` (`WELFARE_MINIMUM_STANDARD`); `WelfareReport` (38-56); `get_welfare_report` (`animal-care.ts:875-919`); observation welfare detail (`observe-alerts.ts:4198-4216`).

**Evidence:** probe P1 - the serialized observation contains none of `premiumFloor`, `minimumStandard`, `welfareFloor`; only band words and the current multiplier are shown.

**Fix:** add the three constants and optionally a small multiplier curve to `WelfareReport` and the welfare detail, and document that 65 starts the premium and 50 is the processor floor.

---

## F9 (Low) - `livestockWelfare` alias has no caller

**Where:** `src/farmbench/engine/livestock-welfare.ts:304` (`export const livestockWelfare = herdWelfare;`).

**Evidence:** repo-wide search finds only the definition; its sibling `welfareIndex` (line 302) has one live caller (`registry-livestock-depth.ts:602`).

**Fix:** delete the alias, or replace the `welfareIndex` call with it if the long name is preferred. Do not keep two aliases for one function.

---

## F10 (Low) - the below-50 discount is shallow near the floor

**Where:** `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier:74-90`.

**Evidence:** 0.998 at 49, 0.96 at 30, 0.9 at 0. At non-processor outlets (where below 50 is allowed) the discount at 49 is ~0.2%, much less than the daily cost of keeping welfare up.

**Fix (hash-affecting, deliberate):** either widen the curve or publish the applied discount in every sale result. Any change moves golden hashes and needs a golden review.

---

## F11 (Medium) - `sell_product` is hidden once the last herd is gone

**Where:** `src/farmbench/tools/registry.ts#availableToolsForState` (1054-1088), `LIVESTOCK_ONLY_TOOLS` (1041-1051), `hasValueAddedInventory` (1058-1061).

**Evidence:** probe P5 - after processing the last head, `sell_product` returns `PHASE_NOT_ALLOWED` (the wire alias of `TOOL_NOT_AVAILABLE`, `src/farmbench/tools/tool-codes.ts:68`) for a valid `spent-hens` lot, while `sell_direct` sells the same lot because it delegates to `sellLivestockProduct` (`src/farmbench/tools/registry/market-channels.ts:1019-1025`).

**Fix:** include livestock-product inventory in the re-admission predicate (e.g. `state.inventory.some((lot) => speciesForLivestockProduct(lot.productId) !== null || NON_ANIMAL_LIVESTOCK_PRODUCTS.has(lot.productId))`), or gate on the union of the livestock domain and any saleable product inventory.

---

## Withdrawn after verification

**F6 (withdrawn) - "`send_to_processing` reports an unapplied welfare multiplier".** Initially suspected because `processorDeliveryAcceptance.priceMultiplier` is only echoed in the result (`markets.ts:1999-2004`) while the payout uses `processorTransportSettlement` (`markets.ts:1806-1833`). On inspection the acceptance `weightPenalty` is zero for every *accepted* load (weights outside the bounds are rejection reasons, `livestock-processing.ts:978-1013`), so `priceMultiplier` equals `welfarePremiumMultiplier(score)` and the transport settlement applies that same premium exactly once (`livestock-processing.ts:1140`). The reported fields are consistent: `welfareMultiplier` is the welfare component, `transportPayoutMultiplier` the transport component. No defect.

## Verified non-findings

- **The suspected dead seam is false:** `welfarePremiumMultiplier` is live in product, live-animal, auction and processor settlement (stage 3 table), and probe P6 shows a posted +34c welfare term and +2 standing.
- **Caller prices are rejected:** `sell_product` returns `INVALID_SALE` for `priceCentsPerUnit` (`registry-livestock-sales.ts:518-530`); `manage_livestock action:sell` echoes `priceCentsPerHead` as ignored (probe P7).
- **Engine quote is the settlement base:** `livestockProductBaseQuoteCents` -> `settledLotPriceCents` (`registry-livestock-sales.ts:677-683`).
- **Welfare floor at the live processor doors:** `processorDeliveryAcceptance` (`livestock-processing.ts:975-977`) and `processorTransportSettlement` (`1133-1137`) both reject below 50.
- **Welfare certification is reachable in-year:** transition years 0, `certificationPracticeReady` gates on the welfare standard (`certifications.ts:458-470`), 8% premium, one annual record, 20% audit.
- **Care raises welfare:** probe P2, 80 -> 87 after one bedding task.
