# Stage 6 — Sale call

**Question.** Is `sellLivestock` exposed through the dispatcher with no counterparty and caller prices rejected? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `sellLivestock` (`registry-livestock.ts:2151`) is dispatched by `manage_livestock action='sell'` -> `LIVESTOCK_ACTION_HANDLERS.sell` (`:2495-2503`); `'sell'` advertised at `:2469-2493`; fallback schema admits `head`, `cullClass`, `monthsLate`, price/transport keys (`src/farmbench/tools/input-schema-fallbacks.json`, `manage_livestock`).
- `[SV]` Caller prices parsed only into `ignoredArgs` (`:2161-2174`); commission/shrink marks ignored (`:2234-2245`); engine curve used (`:2211-2223`).
- `[SV]` `counterpartyId` optional in movement note (`:2377-2379`); no counterparty path by design (comment `:2161-2163`).
- `[SV]` Deadstock scoped ids rejected before cash (`:2268-2289`).

No dispatch defect. **Fix (optional):** include `cullQuoteForHerd(...).priceCentsPerHead` in the result for quoted-vs-settled comparison.
