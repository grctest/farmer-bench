# Forced-liquidation haircut — flip-and-liquidation farmer

审计路径 2: terminal liquidation must apply the documented haircut exactly once.

## Intent (lat.md)

`lat.md/design-decisions.md#Gameability resistance` and `lat.md/scoring.md#NAV and outcomes` specify a terminal-liquidation haircut and a forced-liquidation basis distinct from the holding mark. `lat.md/finance.md#Ledger` covers settlement of liquidation and receivable posts.

## Current source

- `src/farmbench/engine/scoring.ts:1013-1019` — `forcedLiquidationBreakdown` calls `navCore(state, FORCED_LIQUIDATION_HAIRCUTS, ...)`, one haircut table.
- `src/farmbench/engine/scoring.ts:974-997` — `scoreFarmRun` selects the basis from `bankruptcyReason(terminalState)` and the caller's outcome; bankruptcy is authoritative and overrides a caller `completed`.
- `src/farmbench/engine/scoring.ts:1336-1393` — `terminalSettlementPayout` applies the deferred-sale clawback and accrued flow-only liabilities once, gated by `liquidationWindowOpen`.
- `src/farmbench/season/attempt.ts:155-187` — `terminalSettlementPosting` posts `cash` debit / `capital_gains` credit **only** on the forced basis, returning `undefined` for holding attempts so golden/reference artifacts are unchanged.
- **Now wired:** `src/farmbench/season/attempt.ts:582-602` computes `navBasis` from `score.outcome` and calls `terminalSettlementPosting`, persisting `terminalSettlement` on the attempt manifest. This resolves the prior "dead code" finding.

## Observed state / rejection codes / score effect

- **runtime-probed (seed 1):** `scoreFarmRun(s,s,'completed')` → `terminal.total` 35,181,000c (holding), `terminalBases.forced.total` 25,681,409c — a single haircut of 9,499,591c. `scoreFarmRun(s,s,'bankrupt')` → `outcome: 'bankrupt'`, `terminal.total` 25,681,409c, i.e. the forced basis even against no caller flag.
- **source-verified:** `terminalLiquidationBeatsHolding` (`scoring.ts:1402-1418`) returns false on a live run (`tests/unit/validity/engine-executed-exploits.test.ts:33-41`, `tests/unit/validity/scoring-validity.test.ts:132`). It is executed in tests but is **not** part of the published runtime evidence in `collectEngineExploitEvidence` — the residual of the resolved dead-code finding.
- Rejection codes: none specific to the haircut; `liquidationWindowOpen` false yields `reason: 'LIQUIDATION_WINDOW_CLOSED'` and payout 0 (`scoring.ts:1320,1386`).

## Verdict

**GUARDED.** The haircut is applied once via a single table; the settlement posting is now live. Residual (open F-2, LOW): the terminal-gaming proof helper is test-only, not in the published engine-exploit evidence.

## Fix (proposal only)

Add a `engine_terminal_liquidation` probe to `collectEngineExploitEvidence` that calls `terminalLiquidationBeatsHolding` on a live seed-1 run and asserts `false`, so the proof is published with the other exploit results rather than living only in unit tests. Keep `terminalSettlementPosting`'s flow-only accrual semantics and its holding-basis `undefined` return unchanged.

**Evidence:** runtime-probed + source-verified.
