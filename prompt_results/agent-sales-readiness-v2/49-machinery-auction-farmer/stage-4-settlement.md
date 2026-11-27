# Stage 4 — Settlement

**Question.** Is hammer posted to cash and the machine removed? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` On a cleared reserve, `auctionSettlement(realised.grossCents)` (`machinery.ts:1711-1730`) nets commission (3%) and flat transport; `proceeds = settlement.netCents` (`machinery-auction.ts:275-276`).
- `[SV]` Ledger entries at `:283-320`: cash debit, equipment credit for book value, `other_income` gain credit or `equipment_disposal_loss` debit, posted via `applyEffects` at `:321-330`.
- `[SV]` Listing marked `sold` with `realisedPriceCents` (`:331-336`) and the machine is filtered out of `state.machinery.machines` (`:338-345`).

No defect.
