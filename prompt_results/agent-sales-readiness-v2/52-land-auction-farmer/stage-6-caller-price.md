# Stage 6 — Caller price

**Question.** Is a caller-supplied price rejected and the engine quote authoritative? **Verdict: PARTIAL by design.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `priceCents`, `purchasePriceCents` and `salePriceCents` are collected into `ignoredArgs` and never used (`land-auctions.ts:315-319`); the reserve comes from catalog/engine math (`:298-314`).
- `[SV]` `bidCents` is deliberately caller-supplied (`:320-335`) and becomes the annual rent or purchase price if the bid wins (`bidSource:'first_price_sealed_bid'`, `:482`). It is gated by engine reserve (`:344-359`) and neighbour competition (`:367-418`).
- `[SV]` There is no engine-derived "correct price" for a sealed first-price bid; the authoritative parts are reserve and clearing rule.

No mint vulnerability: a caller cannot override catalog price or closing costs.
