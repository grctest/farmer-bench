# Path 5 — No clawback gap

**Verdict: PARTIAL. The ledger guard balances, but the documented terminal payout posting is not wired into any live path.**

## Intent

`lat.md/finance.md#Ledger` (lines 11-15) says every money movement is a balanced posting and `assertLedgerBalanced` guards every state check. `lat.md/scoring.md#NAV and outcomes#Optional NAV buckets and settlement posting` (line 27) says `season/attempt.ts#terminalSettlementPosting` calls `terminalSettlementPayout` only on the forced-liquidation basis, returning balanced ledger entries and resulting cash; holding attempts post nothing. `lat.md/season-workflows.md#Cost and closure reporting` says closure validates and seals archives with no fabricated figures.

## Reality (source-verified)

- `src/farmbench/engine/ledger.ts:141-200` (`postLedgerEntry`) refuses a closed ledger, validates ≥2 positive safe-integer entries with unique accounts (`:398-417`), requires debits == credits (`:164-168`), and appends a sequential `POST-` record. `:223-253` (`assertLedgerBalanced`) re-checks global totals and every posting; both are sound.
- `src/farmbench/engine/scoring.ts:1336-1393` (`terminalSettlementPayout`) builds a `TerminalSettlement` with a cash payout = `max(0, min(grossPayout, residualAssets))` (`:1380-1382`) after clawback and accrued liabilities, gated by `liquidationWindowOpen`. `:1213-1214` fixes the window at 14 days; `:1223-1234` computes the 20% deferred-sale clawback.
- `src/farmbench/season/attempt.ts:155-187` (`terminalSettlementPosting`) returns `undefined` unless `basis === 'forced'`, and builds the balanced `{cash debit, capital_gains credit}` pair only when payout > 0.
- **Call-graph finding:** a repository-wide symbol search finds `terminalSettlementPosting` only at its definition; `terminalSettlementPayout` is referenced by `attempt.ts:164` inside that same unwired function. Neither is called from the dispatcher, driver, season orchestration, or CLI paths inspected. `assertLedgerBalanced` is reached through state-invariant validation, but no terminal payout is ever posted by the live run.
- Consequently, "no negative NAV leak" is delivered by construction (payout never enters state, so cash cannot be inflated), but the documented reconciliation of cash and receivables **after the haircut** is unexercised. `src/farmbench/engine/state/nav.ts:29-35,48-62` only recomputes NAV from state; it does not post or reconcile a settlement.

## Observed effect

No unbalanced posting or negative-NAV leak was found by inspection. The residual risk is the opposite of a leak: the published payout path is dead code, so the closure report cannot show a forced-liquidation cash figure even when the basis is `forced`. Expected divergence recorded, not hidden.

## Classification

| Check | Class |
|---|---|
| Double-entry posting balance | guarded |
| Payout formula clamps to residual assets and zero | guarded (definition) |
| Live terminal posting / cash-receivable reconciliation | absent from call graph |

**Runtime probe:** not run.
