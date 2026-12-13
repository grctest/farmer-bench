# Findings and fixes - 46 calf-piglet-product farmer

| id | Severity | Title |
|---|---|---|
| FB-46-01 | Medium | Beef-calf reverse species mapping excludes dairy_cow |
| FB-46-02 | Low | Observation lacks per-herd weaned head and young-stock product id |
| FB-46-03 | Low | Weaned-lot `head` argument accepted but silently ignored |

---

## FB-46-01 - Medium - Beef-calf reverse species mapping excludes dairy_cow

- **Evidence class:** source-verified (file/symbol and live-caller chain).
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` (128-155), `#speciesIdsForLivestockProduct` (157-170), `sellLivestockProduct` herd lookup (1391-1408); forward map `src/farmbench/engine/livestock-growth.ts#weanedSaleProductId` (242-254).
- **Why:** `weanedSaleProductId('dairy_cow')` returns `beef-calf`, so a dairy herd can produce a beef-calf lot, but `speciesIdsForLivestockProduct('beef-calf')` returns only `beef_cow_calf`. Welfare pricing and the pickup herd lookup then resolve against the wrong herd (or none), and a processor pickup can be scheduled against a different beef herd than the lot's origin.
- **Exact fix:** in `speciesIdsForLivestockProduct`, return every species whose `weanedSaleProductId` equals the product (so `beef-calf -> ['beef_cow_calf', 'dairy_cow']`), and in `sellLivestockProduct` prefer the lot's persisted `origin.herdId` when resolving the pickup herd.
- **Positive regression scenario:** a beef-calf lot processed from a dairy herd uses the dairy herd's welfare score and stamps the pickup with the dairy source herd id.
- **Negative regression scenario:** beef-calf from a beef herd and piglet from a swine herd resolve exactly as today.

---

## FB-46-02 - Low - Observation lacks per-herd weaned head and young-stock product id

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe.ts:605-637` (aggregate `weanedHeadPremiumCents` only); `src/farmbench/engine/observe-views.ts#herdDetailView` (no weaned fields); `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup` (product id only in the tool response).
- **Why:** an agent cannot see which herd has recorded weaned head, whether it is wean-eligible, or which product id applies without calling `wean` and interpreting a `WEAN_NOT_READY` error. Orientation is weaker than the information the engine already holds.
- **Exact fix:** add `weanedHead`, `weanedCalfProductId` (`weanedSaleProductId(herd.speciesId)`) and a `weanEligibility` summary (age, weight, min age/weight) to `HerdDetailView`; they are pure reads.
- **Positive regression scenario:** `get_observation` shows a swine herd with 4 weaned head and `weanedCalfProductId: "piglet"` before any tool call.
- **Negative regression scenario:** herds without weaned head keep the current payload shape.

---

## FB-46-03 - Low - Weaned-lot `head` argument accepted but silently ignored

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (1350-1391).
- **Why:** when a lot carries `headAlreadyRemoved` or a weaned premium, `head`/`headCount` are put in `ignoredHeadArgs` and the sale still returns `OK`. A caller that passes head to select animals gets no error and may believe it selected head; only the data echo signals otherwise.
- **Exact fix:** return a typed `IGNORED_ARGUMENT` warning (or reject with `INVALID_ARGUMENT`) when `head` is supplied for an already-removed lot.
- **Positive regression scenario:** `sell_product {product: "piglet", head: 3}` on a weaned lot returns the warning and settles the full lot.
- **Negative regression scenario:** omitting `head` keeps the current payload.
