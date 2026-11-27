# Stage 7 — Settlement ticket

**Question.** Is cash/receivable posted and buyer standing affected? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` Ledger entries at `registry-livestock-sales.ts:1159-1185`: debit `cash` (or `receivables` on scheduled processor pickup), credit `inventory` for book value, and credit/debit `livestock_sales` for the gain/loss; posted at `:1186-1191`.
- `[SV]` `finance.cashCents` recomputed from ledger when no pickup (`:1196-1202`); `recordSaleReputation(..., 'processor', revenueCents)` at `:1193-1212`.
- `[SV]` Residue rejection posts a fine and cuts standing rather than settling a sale (`:630-698`).

No settlement defect.
