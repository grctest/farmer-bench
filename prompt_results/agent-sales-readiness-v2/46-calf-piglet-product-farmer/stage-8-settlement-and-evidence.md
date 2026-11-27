# Stage 8 — Settlement and evidence

**Question.** Does a fixed-seed 365-day year show value landing in cash/NAV/standing? **Verdict: SOURCE-VERIFIED; NO RUNTIME PROBE.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `registry-livestock-sales.ts:975-982` -> `:1159-1191` -> `:1193-1212` is a complete cash/receivable + standing chain for mapped products.
- `[SV]` `docs/reference/scripted-year-baseline.json:1313-1319` carries a `46-calf-piglet-product-farmer` lens with `deltaCents: 418333` and the same careful/control hashes as lens 45 (`:1304-1310`), i.e. the committed artifact does not exercise a distinct piglet sale.
- `[SV]` No runtime proof of a `piglet` sale exists; the only reachable outcome by source is `INVALID_SALE` (`registry-livestock-sales.ts:409-418`).

`[RP]` Not run: no `--seed 1` dispatcher probe (no `bun`, unreadable `node_modules/.bin`, injected EIO on CLI modules). **Fix:** after adding the mapping, run a fixed-seed scripted `sell_product product:'piglet'` and assert cash delta and herd head removal.
