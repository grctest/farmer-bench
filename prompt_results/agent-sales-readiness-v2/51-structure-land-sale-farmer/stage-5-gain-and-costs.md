# Stage 5 — Gain and costs

**Question.** Do `parcelCapitalGainCents` and `parcelClosingCostsCents` change net cash? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `parcelClosingCostsCents` (`src/farmbench/engine/parcel-transfers.ts:65-70`) is a percentage of price; `parcelCapitalGainCents` (`:74-85`) is `max(0, salePrice - costBasis)`; `parcelSaleNetCashCents` (`:129-134`) subtracts closing costs.
- `[SV]` Live callers: `leases.ts:861,865,866` inside `sell_land` and `src/farmbench/tools/registry/land-auctions.ts:490` on purchases; observation uses the same helpers at `observe-views.ts:1122-1130`.
- `[SV]` In the ledger, `netCashCents` is the cash debit, closing costs are a `professional_fees` debit and gain is an `other_income` credit (`leases.ts:868-898`), with `priceSource:'engine_quote'` reported at `:925`.

No advisory-only defect.
