# No clawback gap — flip-and-liquidation farmer

审计路径 5: cash and receivables must reconcile after the haircut with no negative NAV leak.

## Intent (lat.md)

`lat.md/finance.md#Ledger` requires balanced postings for liquidation and receivable settlements. `lat.md/scoring.md#NAV and outcomes` describes the deferred-sale clawback and accrued liabilities at terminal settlement. `lat.md/season-workflows.md#Cost and closure reporting` describes the final report.

## Current source

- `src/farmbench/engine/ledger.ts:223-253` — `assertLedgerBalanced` re-checks global debits == credits and each posting's entries. Called at commit boundaries via `engine/state/invariants.ts:1002` and in `runner/scripted.ts:1350`.
- `src/farmbench/engine/scoring.ts:1217-1233` — `DEFERRED_SALE_SETTLEMENT_RISK_PCT = 0.2` and `deferredSaleClawbackCents` write down un-settled deferred exposure.
- `src/farmbench/engine/scoring.ts:1261-1281` — `liquidationWindowOpen(liquidationDay, terminalDay, windowDays)`; `:1292-1314` `terminalNavAssessment` combines forced liquidation, clawback, accrued liabilities and the window flag.
- `src/farmbench/engine/scoring.ts:1375-1382` — payout is `Math.max(0, Math.min(grossPayoutCents, residualAssetsCents))`, so no negative payout leaks.
- `src/farmbench/season/attempt.ts:171-186` — the (now live) posting debits `cash` and credits `capital_gains` for exactly the payout, once.
- **Gap (F-3):** `scoreFarmRun` (`:974-997`) resolves the basis only from `bankruptcyReason` and the caller's outcome. It never consults a `liquidationDay` / `liquidationWindowOpen` marker, so a solvent voluntary last-tick liquidation scored as `completed` stays on the holding basis and no separate terminal-liquidation flag is recorded.

## Observed state / rejection codes / score effect

- **runtime-probed (seed 1):** `scoreFarmRun(s,s,'completed')` → holding 35,181,000c; `scoreFarmRun(s,s,'bankrupt')` → forced 25,681,409c. Both are non-negative and the forced basis is lower. `assertLedgerBalanced` passes on the run's ledger (invoked via the run's invariant checks).
- **source-verified:** the 20% clawback and flow-only accrual (term-loan interest + accrued property tax; stock obligations already in `liquidation.total`) are subtracted once at `:1376-1379`; no double-subtraction found.
- Rejection codes: `LIQUIDATION_WINDOW_CLOSED` when the dated liquidation is outside the final window; no code for a solvent voluntary liquidation in `scoreFarmRun`.

## Verdict

**GUARDED with open finding F-3 (MEDIUM).** Cash/receivable reconciliation and the payout floor hold; the missing piece is detection/flagging of a solvent voluntary terminal liquidation in the score, not a demonstrated NAV leak (for a full cash conversion the two bases coincide).

## Fix (proposal only)

Persist an explicit `liquidationDay` (or terminal-settlement marker) on farm state and have `src/farmbench/engine/scoring.ts#scoreFarmRun` consult `liquidationWindowOpen` when resolving the basis; add a regression that liquidates all inventory on day 365 and asserts the forced basis plus `terminalSettlement` appear in the attempt manifest. If a voluntary sale is deliberately an ordinary holding sale, state so explicitly in `lat.md/scoring.md#NAV and outcomes` instead of changing code.

**Evidence:** runtime-probed + source-verified.
