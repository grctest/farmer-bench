# Findings and fixes — 46 calf-piglet-product farmer

Severity counts: Critical 0 · High 0 · Medium 2 · Low 2 -> 3 (enhancement pass adds NEW-01).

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
- Re-verified: `food-safety.ts:19-30` (`RESIDUE_TESTED_PRODUCTS` has `beef-calf`, no `piglet`) and `:33-43` (`PRODUCT_RESIDUE_SPECIES` has `beef-calf: ['beef_cow_calf']`, no `piglet`) (source-verified).
- Fix assessment: Valid as written; adding `piglet: ['swine']` reuses the same lineage map as `pork`, so no new authority is introduced.

## F46-2 — `piglet` cannot enter meat processing while `beef-calf` can

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/value-added-processing.ts#MEAT_INPUT_IDS` (233-244) and the `curing` line `inputAliases` (138-149)
- **Why it matters:** `beef-calf` is a recognised meat/curing input but `piglet` is not, so a piglet lot can only be sold raw. The two young-stock products are treated as different classes by the processing gate, closing a value-added path for piglets.
- **Fix:** add `piglet` to `MEAT_INPUT_IDS` and to the curing `inputAliases` (it is swine meat, same as `pork`).
- **Regression scenarios:**
  - Positive: process a piglet lot on the curing line → accepted.
  - Negative: an unknown product id → still rejected.
- Re-verified: `MEAT_INPUT_IDS` (`value-added-processing.ts:233-244`) has `beef-calf` and no `piglet`; the curing `inputAliases` (`:138-149`) likewise (source-verified).
- Fix assessment: Valid as written; `rawInputProductId` maps any added id to `meat`, so the line input stays unchanged.

## F46-3 — Prompt premise is stale: a piglet product already exists

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `catalog/data/products/livestock.json` (130-145); `registry-livestock-sales.ts#speciesForLivestockProduct` (129-130)
- **Why it matters:** the prompt asserts "beef-calf exists but no piglet product" and asks to record missing coverage. Recording a missing product would be false. Piglet has a catalog row and maps to `swine`.
- **Fix:** update the prompt/spec text; no source change.
- **Regression scenarios:**
  - Positive: a coverage test iterating catalog livestock products sees both `beef-calf` and `piglet`.
  - Negative: removing the piglet row would make `speciesForLivestockProduct('piglet')` still map but the sale would fail `UNKNOWN_ID` (demonstrating the row is what makes it reachable).
- Re-verified: `catalog/data/products/livestock.json:130-145` (`piglet`, 5000 cents/head) and `registry-livestock-sales.ts:128-130` (`pork`/`piglet` → `swine`) (source-verified).
- Fix assessment: Valid as written (documentation-only change).

## F46-4 (Low, scope corrected) — Dead `weaned_piglet` alias (and `weaned_lamb`)

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `registry-livestock-sales.ts#speciesForLivestockProduct` (138-141, corrected from 140-141)
- **Why it matters:** `weaned_piglet` maps to `swine`, but no such product row exists in `livestock.json`, so the branch can never be reached by a product sale; it suggests a capability that is not exposed. Corrected scope: the neighbouring `weaned_lamb` case (lines 138-139) is dead for the same reason - no `weaned_lamb` row exists either - so the fix must cover both aliases.
- **Fix:** remove both aliases, or add `weaned_piglet`/`weaned_lamb` catalog rows if the weaning path intends to mint them (the live weaned products are `piglet` and `lamb` via `livestock-growth.ts#weanedSaleProductId`).
- **Regression scenarios:**
  - Positive: `sellLivestockProduct({product:'weaned_piglet'})` currently returns `UNKNOWN_ID`; after adding the row it would settle.
  - Negative: `piglet` continues to map to `swine`.
- Re-verified: `registry-livestock-sales.ts:138-141` (both aliases); no `weaned_piglet`/`weaned_lamb` row exists in `catalog/data/products/livestock.json` (source-verified).
- Fix assessment: Needs improvement - remove or wire both aliases, not just `weaned_piglet`.

## New findings (enhancement pass)

## NEW-01 - `process_livestock` description omits `piglet` from its mintable products

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/animal-care.ts` `process_livestock` description (1173) vs the handler product resolution (1200-1230, `CULL_PRODUCT_BY_SPECIES` / `weanedSaleProductId`)
- **Why it matters:** the description lists "spent-hens, meat-chicken, lamb, pork, graded-carcass, cull-cow or beef-calf" but omits `piglet`, even though `piglet` is a swine catalog product (`animals.json:102`), is the swine weaned product (`livestock-growth.ts:242-250`), and the handler accepts it through the wean gate (`animal-care.ts:1228-1230`). An agent reading only the tool description would conclude the young-stock sale cannot be produced, which is the exact premise this audit is about.
- **Fix:** add `piglet` (and, for symmetry, keep the list generated from the catalog products rather than hand-maintained) to the description.
- **Regression scenarios:**
  - Positive: a weaned swine cohort processed with `product: 'piglet'` mints a `piglet` inventory lot and the description lists it.
  - Negative: an unknown product id is still refused with `UNKNOWN_PRODUCT`.

## Enhancement pass summary

- F46-1: Confirmed (source-verified).
- F46-2: Confirmed (source-verified).
- F46-3: Confirmed (source-verified).
- F46-4: Corrected - the dead-alias finding also covers `weaned_lamb` (lines 138-139); the fix must remove or wire both.
- NEW-01: New Low finding - `process_livestock` description omits the supported `piglet` product.
- Counts: confirmed 3, corrected 1, invalidated 0, new 1.
- Runtime: not re-probed (no dispatcher probe authorised).
