# Stage 3 — Species mapping

**Question.** Does `speciesForLivestockProduct` map every live young-stock id, or does piglet no-op/misroute? **Verdict: EXPLICIT REJECTION — HIGH.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `speciesForLivestockProduct` (`registry-livestock-sales.ts:104-130`) maps `beef-calf`/`cull-cow` -> `beef_cow_calf`, `weaned_piglet` -> `swine`, `weaned_lamb` -> `sheep`, but has **no `piglet` case** (`:127-128` default `null`).
- `[SV]` `isMappedLivestockProduct` (`:168-173`) accepts only a mapped species or the honey exemption (`NON_ANIMAL_LIVESTOCK_PRODUCTS`, `:153-155`). `sellLivestockProduct` rejects unmapped catalog rows with `code: 'INVALID_SALE'`, reason "catalogued livestock product has no source species mapping" (`:409-418`) before gate, inventory or ledger work.
- `[SV]` `speciesIdsForLivestockProduct` (`:132-145`) has no piglet fallback; `weaned_piglet` is in `WEANED_LIVESTOCK_PRODUCTS` (`:162-165`) but is **not** a catalog row in `livestock.json`.
- `[SV]` Therefore neither `piglet` nor `weaned_piglet` can be sold today: catalog row without mapping, or mapping without row.

**Finding (HIGH).** Piglet product coverage is inert. **Fix:** add `case 'piglet': return 'swine';` to `speciesForLivestockProduct` (`:104-130`) and decide whether `weaned_piglet` should get a catalog row; add a catalog-lint cross-check so every livestock product has a mapping.
