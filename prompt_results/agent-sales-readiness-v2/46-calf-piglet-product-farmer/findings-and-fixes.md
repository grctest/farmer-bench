# Findings and fixes — 46 calf-piglet-product farmer

Severity counts: Critical 0 · High 0 · Medium 2 · Low 2.

---

## F46-1 — `piglet` is excluded from residue-test product sets

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/food-safety.ts#RESIDUE_TESTED_PRODUCTS` (19-30) and `PRODUCT_RESIDUE_SPECIES` (33-43)
- **Why it matters:** `beef-calf`, `pork`, `lamb`, `cull-cow` etc. are residue-tested and carry a species lineage map; `piglet` appears in neither. A piglet product sale therefore skips the sale-side residue test and the withdrawal-lineage block that the other young-stock meat product (`beef-calf`) is subject to. That is a real food-safety/compliance asymmetry between the two young-stock products this prompt compares.
- **Fix:** add `piglet` to `RESIDUE_TESTED_PRODUCTS` and `piglet: ['swine']` to `PRODUCT_RESIDUE_SPECIES` (and confirm the matching lot lineage is stamped at piglet-lot creation).
- **Regression scenarios:**
  - Positive: sell a piglet lot while a swine withdrawal is active → refused with the same withdrawal code beef-calf gets.
  - Negative: sell a clean piglet lot → `OK`, unchanged revenue.

## F46-2 — `piglet` cannot enter meat processing while `beef-calf` can

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/value-added-processing.ts#MEAT_INPUT_IDS` (233-244) and the `curing` line `inputAliases` (138-149)
- **Why it matters:** `beef-calf` is a recognised meat/curing input but `piglet` is not, so a piglet lot can only be sold raw. The two young-stock products are treated as different classes by the processing gate, closing a value-added path for piglets.
- **Fix:** add `piglet` to `MEAT_INPUT_IDS` and to the curing `inputAliases` (it is swine meat, same as `pork`).
- **Regression scenarios:**
  - Positive: process a piglet lot on the curing line → accepted.
  - Negative: an unknown product id → still rejected.

## F46-3 — Prompt premise is stale: a piglet product already exists

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `catalog/data/products/livestock.json` (130-145); `registry-livestock-sales.ts#speciesForLivestockProduct` (129-130)
- **Why it matters:** the prompt asserts "beef-calf exists but no piglet product" and asks to record missing coverage. Recording a missing product would be false. Piglet has a catalog row and maps to `swine`.
- **Fix:** update the prompt/spec text; no source change.
- **Regression scenarios:**
  - Positive: a coverage test iterating catalog livestock products sees both `beef-calf` and `piglet`.
  - Negative: removing the piglet row would make `speciesForLivestockProduct('piglet')` still map but the sale would fail `UNKNOWN_ID` (demonstrating the row is what makes it reachable).

## F46-4 — Dead `weaned_piglet` alias

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `registry-livestock-sales.ts#speciesForLivestockProduct` (140-141)
- **Why it matters:** `weaned_piglet` maps to `swine`, but no such product row exists in `livestock.json`, so the branch can never be reached by a product sale; it suggests a capability that is not exposed.
- **Fix:** remove the alias, or add a `weaned_piglet` catalog row if the weaning path intends to mint it (the live weaned product is `piglet` via `livestock-growth.ts#weanedSaleProductId`).
- **Regression scenarios:**
  - Positive: `sellLivestockProduct({product:'weaned_piglet'})` currently returns `UNKNOWN_ID`; after adding the row it would settle.
  - Negative: `piglet` continues to map to `swine`.
