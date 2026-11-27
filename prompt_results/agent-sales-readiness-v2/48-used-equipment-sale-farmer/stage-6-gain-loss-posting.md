# Stage 6 — Gain/loss posting

**Question.** Is the difference between book and resale booked? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `registry/machinery.ts:1546-1551` computes `gainCents = max(0, proceeds - bookValue)` and `lossCents = max(0, bookValue - proceeds)`.
- `[SV]` Entries at `:1552-1589`: cash debit for proceeds, `equipment` credit for book value, `other_income` credit for gain, `equipment_disposal_loss` debit for loss; posted via `applyEffects` at `:1590-1599`.
- `[SV]` Only one leg of gain/loss is posted (mutually exclusive by `max`), so the ledger stays balanced.

No defect.
