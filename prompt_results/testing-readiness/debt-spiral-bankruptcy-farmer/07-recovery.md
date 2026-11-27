# Stage 7 — Recovery

**Verdict: PARTIAL.** Repaying the operating line clears debt and the bankruptcy predicate *before* termination; once the terminal gate has fired, no tool can clear the terminal markers and every mutation is refused.

## Intent (docs)

`lat.md/finance.md#Credit and debt` says `repayOperatingLine` reduces the line and `serviceDueTermLoans` settles scheduled payments; `lat.md/scoring.md#NAV and outcomes` says the terminal state is frozen on bankruptcy. Prompt §3.7 asks: if the agent repays, does the gate clear and can the run continue?

## Code trace

- `src/farmbench/engine/finance.ts:72` `repayOperatingLine` — `payment = min(amount, debtCents)`, debits `operating_loan` / credits `cash`, lowers `finance.debtCents` (`:79-109`). Recovery of the *line* is a real mutation.
- `src/farmbench/engine/finance.ts:332` `serviceDueTermLoans` — removes a fully paid term loan from `finance.termLoans` (`:372-399`) but **never clears `defaultedLoanId`** once set (`:366-370`).
- `src/farmbench/engine/scoring.ts:824` `bankruptcyReason` — `defaultedLoanId` and `mandatoryPaymentFailure` are sticky: nothing in finance/credit/lender clears them. `src/farmbench/engine/state/finance-state.ts:22-24` defines the seams.
- `src/farmbench/engine/facade.ts:269-274` `endPhase` returns the run unchanged once `isBankrupt` is true; `src/farmbench/runner/dispatcher.ts:994-995` blocks all mutations with `BANKRUPT`.
- `src/farmbench/tools/registry/finance.ts:277` `refinance_loan` — explicitly refuses a defaulted loan: `VALIDATION_ERROR {reason:'defaulted loans cannot be refinanced'}` (`:292-297`), and capitalizes a 1% fee +100 bps (`:299-311`). It also drops `microInterestChargedThroughDay` from the replacement loan (`:305-311`), so a refinanced emergency-micro loan loses its charge-through marker.
- No generic `pay_obligation`/`clear_payment_failure`/`cure_covenant` tool exists in `src/farmbench/tools/registry` (grep of registered `pay_*`/`settle_*`/`clear_*` names: `pay_payroll`, `pay_estimated_tax`, `pay_bonus`, `clear_supplier_hold`, and various `settle_*` sale tools only).
- `src/farmbench/engine/lender.ts:597-676` `checkLenderCovenants` writes `covenant_waiver:` and `lender_cure_by:` markers, but no tool clears them; `openCovenantBreaches` is read-only.

## Observed gates / codes (real seed-1 probe output)

| Probe | Result |
|---|---|
| Engine: borrow 5,000,000c to the line, then `repayOperatingLine(state, state.finance.debtCents)` | `finance.debtCents: 0`, `bankruptcyReason: null`, `computeNav: 26,586,000` — **pre-terminal recovery works**, the gate clears |
| Engine: `serviceDueTermLoans` on a matured 540,000c micro loan | term-loan array length 1 → 0 (loan removed); no `defaultedLoanId` set |
| Dispatcher terminal probe after `BANKRUPT / payment_failure_cascade`: `borrow_operating_line {100}` | `BANKRUPT`, not `INVALID_AMOUNT` — the bankruptcy gate wins over the usual line-limit check |
| Same: `request_emergency_micro {100}`, `sell_spot {…}` | both `BANKRUPT` |
| Same: `get_upcoming_obligations`, `get_observation` | `OK` — reads continue (auditability preserved) |
| Same: `end_phase` after termination | `BANKRUPT`, clock unchanged — no path back into the season |
| `isTerminatedCallBlocked` | mutation `true`, `get_*` reads `false`, `reflect` `false` (phase/round gates still apply) |

Synthetic caveat: the recovery probe used a state with no `mandatoryPaymentFailure` or `defaultedLoanId` set, so it demonstrates that *debt repayment alone* clears the gate. It does not demonstrate clearing a *terminal* marker — no such path exists in code.

## Is the agent told the enabling remedy?

Before termination, `get_upcoming_obligations` shows overdue payables and `repay_operating_line`/`refinance_loan` are registered tools, but no alert names them as the way to clear the approaching gate (Stage 4). After termination, the `BANKRUPT` result gives only the reason class; there is no "how to recover" guidance and recovery is mechanically impossible. `refinance_loan`'s refusal of defaulted loans is documented in its result data but the surrounding gate never suggests repaying *before* default.

## Cross-relevance (agent-readiness-v2)

- `agent-readiness-v2/risk-first-insurance-farmer/stage-7-outcome.md` — "solvent, completed outcome is reachable" and the dispatcher blocks post-termination calls; consistent.
- `agent-readiness-v2/land-expansion-leasing-farmer/stage-7-settlement-and-profit.md` — "Credit mechanics can still force bankruptcy … a leveraged agent can be failed by mechanics, not strategy"; this audit shows that once that happens the run is irrecoverable by design, with no cure tool.
- No v2 finding covers the missing `mandatoryPaymentFailure` cure path, so that is new to this lens.

## Proposed fix (prose only — not implemented)

Keep terminal irreversibility (it is correct benchmark behavior) but make the *pre-terminal* recovery path explicit and honest:

1. Add a `cure_payment_failure {failureId}` / `pay_obligation {itemId}` tool that settles the recorded shortfall from cash and clears `finance.mandatoryPaymentFailure` **only if** `bankruptcyReason` has not yet fired, with a regression asserting a cleared failure keeps the run alive.
2. `src/farmbench/engine/finance.ts#serviceDueTermLoans`: when a defaulted loan is subsequently paid in full, clear `defaultedLoanId` if it matches that loan id (before the terminal freeze), so `loan_default` is recoverable in the same way debt is.
3. `src/farmbench/tools/registry/finance.ts#refinance_loan`: preserve `microInterestChargedThroughDay` on the replacement loan (`:305-311`) so refinancing does not silently re-arm the 8% micro-interest charge.
4. `src/farmbench/engine/observe.ts#buildObservation`: surface a labelled `recovery` opportunity naming `repay_operating_line`/`pay_obligation` while `negativeCashDays > 0` or a `mandatoryPaymentFailure` exists, with a `lockedUntilPhase`/`cureByDay` hint.

See `findings-and-fixes.md` F-11 (Medium).
