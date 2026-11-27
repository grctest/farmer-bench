# Stage 7 — Settlement ticket

**Question.** Is cash posted and the engine quote authoritative? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `leases.ts:868-898` posts a balanced ledger: cash debit `netCashCents`, `professional_fees` debit closing costs, `land` credit book basis, `other_income` credit gain; `:899-913` recomputes `finance.cashCents` and removes the parcel and its fields.
- `[SV]` `salePriceCents`/`costBasisCents` caller keys are collected into `ignoredArgs` (`:776-784`) and reported with `callerPricing.status` at `:928-932`.
- `[SV]` `parcel-cost basis` comes from catalog per-acre price plus closing costs or recorded market value (`parcel-transfers.ts:93-116`), not from caller input.

No settlement defect.
