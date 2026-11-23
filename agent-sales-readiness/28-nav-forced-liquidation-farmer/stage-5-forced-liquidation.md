# Stage 5 — Forced liquidation

The prompt's headline suspicion — that `FORCED_LIQUIDATION_HAIRCUTS` and `forcedLiquidationNav` are scoring-only math disconnected from `computeNav` — is **disproven** by source: both bases are assembled by the same `navCore` fold and the forced basis is consumed by snapshots, scoring and bankruptcy handling. The real gap is downstream: the terminal *payout* machinery (`terminalNavAssessment`, `terminalSettlementPayout`, `terminalLiquidationBeatsHolding`) has no production caller, so haircuts select a reported valuation basis but no liquidation cash is ever posted by that path.

## What works

- `FORCED_LIQUIDATION_HAIRCUTS` (`src/farmbench/engine/scoring.ts:497-512`) is passed to `navCore` by `forcedLiquidationBreakdown` (`:634-639`), which backs `forcedLiquidationNav` (`:578-583`). `computeNav` uses `RAW_HAIRCUTS` (`:477-482,518-533`) through the same `collectRawSums`/`assembleNav` pipeline (`:325-474`). Both tables share the same 14 keys, so the bases cannot silently select different buckets. [[lat.md/scoring#NAV and outcomes]]
- Live callers are abundant: `navSnapshot` switches to forced when bankrupt (`engine/facade.ts:299-310`); `scoreFarmRun` selects `terminalForced` for every non-`completed` outcome (`scoring.ts:619-620`); `state/nav.ts#navFor` exposes both bases (`:29-35`); persistence scores through `scoreFarmRun` (`persistence/run-store.ts:426`), as do `season/attempt.ts:521`, `runner/scripted.ts:781`, `runner/personas.ts:388` and `validity/nightly-harness.ts:195`.
- Bankruptcy is authoritative and live: `bankruptcyReason` (`scoring.ts:1005-1023`) is checked by the dispatcher (`runner/dispatcher.ts:1230,1454`) and phase advance (`runner/phase-advance.ts:300`); `scoreFarmRun` recomputes it rather than trusting a caller's `completed` (`:602-605`). [[lat.md/simulation#Phase clock]]
- The liquidation-window and deferred-sale policy constants exist and are covered by tests (`LIQUIDATION_WINDOW_DAYS = 14`, `DEFERRED_SALE_SETTLEMENT_RISK_PCT = 0.2`, `scoring.ts:797-818`; `tests/unit/engine/terminal-nav-hardening.test.ts:57-74`).

## What is broken or missing for an AI agent

- **Terminal liquidation payout is dead production code.** `terminalNavAssessment` (`scoring.ts:876-898`), `terminalSettlementPayout` (`:920-976`) and `terminalLiquidationBeatsHolding` (`:985-1001`) have no caller in `src/` outside their own definitions: the only references are public re-exports (`public/engine.ts:861`; `public/engine-core.ts:147`), tests, and a hand-built exploit-bot calculation with literal numbers (`validity/exploits.ts:388-392,467-473`). No liquidation cash is posted by the run lifecycle.
- **The supporting helpers are likewise confined to that dead path.** `deferredSaleClawbackCents` (`:807-818`), `accruedLiabilitiesCents` (`:831-839`) and `liquidationWindowOpen` (`:845-865`) are only called from `terminalNavAssessment`; `exploits.ts:471-472` subtracts literal fields from a hand-built object, not from a live assessment.
- **Haircuts never touch a real sale.** They rescale the *reported forced NAV* only. A sale itself settles at the engine quote through `sellSpotLot` (`engine/markets.ts:376-502`); there is no tool or settlement step that liquidates the whole farm at haircut factors and credits the payout. For a `completed` season the terminal basis is the holding mark (`scoring.ts:619-620`), so haircuts are invisible to the score entirely.
- **No agent-facing liquidation tool.** There is no `liquidate_farm`/`terminal_settlement` registration; `get_nav_breakdown` reports a book value but cannot trigger the payout.

## How to fix

- Wire `terminalSettlementPayout(state, liquidationDay, terminalDay, deferredExposure)` into the terminal run path in `season/attempt.ts` (near `:521`) or `persistence/run-store.ts:426`, and post its `payoutCents` to the ledger rather than returning it only to tests.
- Make the exploit probe consume the same live assessment (`terminalNavAssessment`) instead of literal `holdingNavCents`/`forcedLiquidationNavCents` fields, so the anti-gaming claim is verified against real state.
- Expose a read-only `get_liquidation_quote` tool that calls `forcedLiquidationBreakdown` and `terminalNavAssessment`, and document that haircuts affect the score only for non-completed outcomes unless a real liquidation is executed.

## Evidence

Source-verified caller traces: `scoring.ts:325-474,477-482,497-512,518-533,578-583,619-620,634-639,797-818,831-839,845-865,876-898,920-976,985-1001,1005-1023`; `engine/facade.ts:299-310`; `state/nav.ts:29-35`; `runner/dispatcher.ts:1230,1454`; `runner/phase-advance.ts:300`; `persistence/run-store.ts:426`; `season/attempt.ts:521`; `validity/exploits.ts:388-392,467-473`; `public/engine.ts:861`. Probe unavailable (F-08).
