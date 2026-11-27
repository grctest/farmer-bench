# Findings and fixes — calf-piglet-product farmer

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## F-01 — HIGH: catalogued `piglet` has no species mapping, so every sale is rejected
`livestock.json` has `piglet` at 5000c/head; `speciesForLivestockProduct` (`registry-livestock-sales.ts:104-130`) omits it; `isMappedLivestockProduct` (`:168-173`) therefore fails and `sellLivestockProduct` returns `INVALID_SALE` (`:409-418`). No cash, inventory or herd effect. **Fix:** add `case 'piglet': return 'swine';` and add a catalog-lint rule requiring a mapping for every livestock product.

## F-02 — MEDIUM: `weaned_piglet` maps to `swine` but has no catalog row
`registry-livestock-sales.ts:125-126,162-165` maps/flags `weaned_piglet`, but `livestock.json` has no such row, so it returns `UNKNOWN_ID` at `:403-408`. **Fix:** either add the row or document `weaned_piglet` as a modifier on `piglet` (as `weaned_calf` is on `beef-calf`, `:158-161`).

## F-03 — LOW: observation does not pre-flag unsellable catalog products
No young-stock slice in `observe-views.ts`; unmapped products are discovered only at sale time. **Fix:** project `speciesIdsForLivestockProduct` into the inventory slice with `saleable:false` for unmapped ids.

## F-04 — LOW: reference lens does not distinguish this scenario
`docs/reference/scripted-year-baseline.json:1304-1319` gives lens 45 and 46 identical deltas/hashes. **Fix:** add a distinct piglet-sale counterfactual once the mapping exists.

## Verified working (not findings)
`beef-calf` catalog row and species mapping; `gradeMultiplier` reach to cash; caller-price rejection; correct herd removal; cash/receivable posting and reputation. See stages 2,4-7.

## Runtime status
`[RP]` No probe executed; see Verification boundary. All findings `[SV]`.
