# Stage 7 — Settlement ticket

**Question.** Is cash posted and the herd mutated? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `netRevenueCents` computed at `registry-livestock.ts:2332-2340`; balanced `postLedgerEntry` debits `cash`, credits `livestock_sales` at `:2344-2363`; `finance.cashCents` recomputed at `:2390`.
- `[SV]` Herd mutation at `:2364-2371`: `head -= head`, `valueCents -= unitValue*head` (capped), reported as `herdValueRemovedCents` at `:2412`.
- `[SV]` Movement appended (`:2372-2382`); `recordSaleReputation(..., 'livestock_buyer', netRevenueCents)` at `:2384-2396`.
- `[SV]` Zero-revenue sales skip ledger posting (`:2345-2347`) but still remove herd value.

No settlement defect beyond stage-5 mortality caveat. **Fix:** none required for cash/NAV correctness.
