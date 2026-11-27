# Stage 6 — Animal mutation

**Question.** Does the sale remove animals from the correct species cohort? **Verdict: WORKS for mapped products.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `productSpecies = speciesForLivestockProduct(productId)` at `registry-livestock-sales.ts:1117`; `herdIndex` finds the first herd with that `speciesId` and enough head (`:1118-1124`). If none exists, `headRemoved` is set to 0 (`:1125`) — the sale still settles cash from inventory, so a missing herd does not mint revenue from nothing (inventory lots are debited at `:1066-1087`).
- `[SV]` Removal uses `removeHeadAndValue` (`:1150-1157`), dropping the herd entirely at zero head. Weaned products skip head removal because head was written off at weaning (`:1105-1108,162-165`).
- `[SV]` For piglet, execution never reaches this stage because of the `:409-418` rejection.

**Finding (LOW).** A mapped product with no matching live herd still settles from inventory without a herd removal (`headRemoved = 0`); acceptable for weaned products but worth an explicit `sourceHerdMissing` flag for agents.
