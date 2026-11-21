# Stage 6 — Terminal path

**Verdict: GUARDED for the gate, PARTIAL for insolvency mechanics.** `bankruptcyReason` is genuinely the single shared predicate across snapshots, dispatcher, scoring and phase advancement; liquidation priority/discharge exist and compute correctly but are only reachable through a published helper with no production caller.

## Intent (docs)

`lat.md/finance.md#Obligations, tax, and bankruptcy` calls `bankruptcyReason` the authoritative terminal failure check that snapshots, dispatcher and scoring share. `lat.md/scoring.md#NAV and outcomes` says scoring always carries both bases and bankruptcy forces the liquidation basis. `lat.md/information-programs.md#Insolvency and support` says `liquidationPriority`, `debtDischarge` and `fsaPaymentCents` "feed the terminal settlement". `lat.md/runner-internals.md#Guards, limits, and validation` describes the post-bankruptcy call guard. `lat.md/scoring.md#Rankability and validity gates` — bankrupt is a rankable outcome.

## Code trace

- `src/farmbench/engine/scoring.ts:824` `bankruptcyReason` — four reasons in priority order: `defaultedLoanId` → `'loan_default'`, `mandatoryPaymentFailure` → `'payment_failure_cascade'`, `insolventDays >= 3` → `'insolvent'`, and `cashCents < −200000 && debtCents >= operatingLineCents && negativeCashDays >= 5` → `'persistent_negative_cash'`. `:314` `isBankrupt` delegates to it.
- `src/farmbench/engine/scoring.ts:420` `scoreFarmRun` — `:428` recomputes bankruptcy from the terminal state so a caller-supplied `'completed'` cannot select the holding basis; `:443-444` terminal basis = holding only when resolved outcome is `completed`; `:452-453` always carries `openingBases`/`terminalBases`. `:326` `FORCED_LIQUIDATION_HAIRCUTS`.
- `src/farmbench/engine/facade.ts:269-274` `endPhase` returns the run unchanged when bankrupt; `:295-305` `navSnapshot` selects forced basis.
- `src/farmbench/runner/dispatcher.ts:994-995` — `bankruptcyReason(session.run.state)` + `isTerminatedCallBlocked(name)` returns `BANKRUPT {reason}`; `:1270` `availableTools` returns `[]` when bankrupt. `src/farmbench/runner/invoke-guards.ts:27` — only `reflect` and `get_*` survive.
- `src/farmbench/runner/phase-advance.ts:300` and `src/farmbench/runner/scripted.ts:190,682` also branch on the same predicate.
- `src/farmbench/engine/fsa.ts:4` `isInsolvent`, `:27` `liquidationPriority` (cash→equipment→land→livestock→inventory), `:42` `debtDischarge`, `:72` `insolvencyRecovery`, `:104` `fsaPaymentCents`.
- `src/farmbench/engine/scoring.ts:739` `terminalSettlementPayout` — `:756` calls `insolvencyRecovery(...)` with the five liquidation buckets (`:759-774`) and returns `insolvency` in the settlement (`:793`). **Call-site audit: `terminalSettlementPayout` has no caller anywhere in `src/`** (only its definition). Live terminal scoring uses `forcedLiquidationBreakdown` (`:462`) directly, with haircuts but no priority/discharge.

## Observed gates / codes (real seed-1 probe output)

| Probe | Result |
|---|---|
| `bankruptcyReason` with `defaultedLoanId:'CREDIT-equipment_term-X'` | `'loan_default'` |
| `bankruptcyReason` with `mandatoryPaymentFailure:{kind:'lease_rent',...}` | `'payment_failure_cascade'` |
| `bankruptcyReason` with `insolventDays:3` | `'insolvent'` |
| `bankruptcyReason` with cash −300,000c, debt = line, `negativeCashDays:5` | `'persistent_negative_cash'`; with 4 days → `null` |
| Dispatcher `end_phase` on the failing Night | `BANKRUPT :: {"reason":"payment_failure_cascade"}` — also `end_day` and subsequent `end_phase` return the same |
| Dispatcher mutations after termination | `borrow_operating_line`, `request_emergency_micro`, `sell_spot` → all `BANKRUPT :: {"reason":"payment_failure_cascade"}` |
| Dispatcher reads after termination | `get_upcoming_obligations` → `OK`; `get_observation` → `OK` (terminal view still rendered) |
| `scoreFarmRun(opening, terminal)` | `outcome:'bankrupt'`, `profitCents:−21,474,669`, `terminalBases.holding.total:11,072,173`, `terminalBases.forced.total:5,111,331` |
| `navSnapshot` after termination | `navBasis:'forced'`, `navCents:5,111,331` (forced, not holding) |
| Clock after termination | ticks 4 → 4 after an extra `end_phase` — frozen |
| Engine `terminalSettlementPayout(bankrupt, undefined, 365)` | `insolvency:{insolvent:false, liquidationOrder:['cash','equipment','land','livestock','inventory'], recoveredCents:900000, dischargedCents:900000, remainingDebtCents:0}`; `reason:'SETTLED'` |

Engine probe `F.score` independently confirmed the same behavior with a `loan_default` state: outcome `bankrupt`, holding NAV 26,586,000c vs forced 20,625,100c.

## Is the agent told the enabling remedy?

After termination there is no remedy by design: all mutating tools are blocked with `BANKRUPT`, and only reads/reflect survive. The `BANKRUPT` result names only the class (`payment_failure_cascade`, `loan_default`, etc.), not the failed installment or the required action. Before termination the agent is not told which of the four thresholds is closest; `get_lender_status` and `get_credit_status` are argument calculators (Stage 1), so they cannot report actual `negativeCashDays`, `insolventDays` or `mandatoryPaymentFailure`.

## Cross-relevance (agent-readiness-v2)

- `agent-readiness-v2/risk-first-insurance-farmer/stage-6-settlement.md` **RF-12** — "documented insolvency mechanics are dead: `isInsolvent`, `liquidationPriority`, `debtDischarge` exist only in `fsa.ts` and public barrels; no runtime callers. Terminal settlement uses `forcedLiquidationBreakdown` instead." **Confirmed with a nuance:** those three helpers are now composed into `insolvencyRecovery`, which *is* called — but only by `terminalSettlementPayout`, which itself has no production caller, so the live outcome is unchanged. The `lat.md/information-programs#Insolvency and support` claim that they "feed the terminal settlement" remains inaccurate for the shipped game loop.
- `agent-readiness-v2/risk-first-insurance-farmer/stage-7-outcome.md` — verifies `bankruptcyReason(state)===null` and `scoreFarmRun(...).outcome==='completed'` are reachable on seed 1, and that bankrupt is rankable; consistent with this audit.
- `agent-readiness-v2/perennial-orchard-vineyard-farmer/stage-6-exit.md` / `stage-7-profit.md` — records that a credit-funded over-leveraged run can now survive to day 365 and end deeply unprofitable rather than immediately bankrupt; this audit's 900M-loan probe reproduces that silent-survival path.

## Proposed fix (prose only — not implemented)

1. Wire `src/farmbench/engine/scoring.ts#terminalSettlementPayout` into the bankrupt branch of `scoreFarmRun` (or the season attempt finalizer) and publish its `insolvency` object in the result/score card, so `liquidationPriority`/`debtDischarge` actually "feed terminal settlement" as documented. Add a regression asserting a bankrupt outcome carries the priority-ordered insolvency breakdown.
2. Add a state-backed `get_financial_status` (or extend `get_lender_status`) reporting `negativeCashDays`, `insolventDays`, `mandatoryPaymentFailure`, current NAV basis and the closest bankruptcy threshold, so an agent sees the terminal path approaching.
3. `src/farmbench/runner/dispatcher.ts` bankruptcy gate: include the failed payment kind/id in `BANKRUPT` data (`{reason, paymentFailure}`) for auditability.

See `findings-and-fixes.md` F-10 (High).
