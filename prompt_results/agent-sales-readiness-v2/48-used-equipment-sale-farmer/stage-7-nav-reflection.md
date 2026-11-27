# Stage 7 — NAV reflection

**Question.** Does removal and cash posting change the scored machinery bucket? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `sellMachine` filters the machine out of `state.machinery.machines` (`equipment-acquisition.ts:89-95`); the tool passes the posted state (`:1601-1606`).
- `[SV]` `collectRawSums` re-sums remaining machines' `resaleValueCents` (`src/farmbench/engine/scoring.ts:549-552`) and `assembleNav` applies the machinery haircut (`:661`), so the bucket falls by the sold machine's live resale (not purchase cost).
- `[SV]` The gain/loss legs (stage 6) are separate income/loss accounts, so cash and NAV reconcile.

No defect.
