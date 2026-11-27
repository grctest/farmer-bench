# Stage 6 — Remedy probe

A breach must debit cash/fees, not merely emit a notice; this stage traces the remedy helper and its single live caller.

## Intent (docs)

`lat.md/finance.md#Lender covenants and collateral` says "a breach is checked at a fixed day and remedied through a named path rather than an opaque failure"; `lat.md/error-model.md` defines notice behavior.

## Source-verified chain

- `src/farmbench/engine/lender.ts#covenantRemedy:401-419` returns `{breached:false,...}` for zero breaches and otherwise `{waiverFeeCents: WAIVER_REQUEST_FEE_CENTS (25_000) × breachCount, rateStepUpPts: BREACH_RATE_STEP_UP_PTS (1), cureByDay: COVENANT_CHECK_DAY (306)}`.
- Its only live caller is `checkLenderCovenants:827` inside the first-breach-of-year branch (`:823-879`). There, `postLedgerEntry` debits `professional_fees` and credits `cash` for the fee (`:828-844`), `finance.cashCents` is set from `accountBalanceCents(ledger,'cash')` (`:848-851`), `lender_spread_step_up_pts` is incremented (`:859-864`), and a `COVENANT_WAIVER` notice is appended (`:866-876`).
- The waiver key is `${COVENANT_WAIVER_PREFIX}${clock.yearIndex}` (`:823`), so only one fee per year; later breaches in the same year take the branch at `:880-918` and can post a `COVENANT_DEFAULT` at `clock.day > 306` via `recordLoanDefaultConsequences` (`:886-889`), not a second fee.
- `cureByDay === 306` equals the check day, so the published cure deadline is already past when issued (F5).

## Verdict

**Functional but thin.** The waiver is a genuine cash debit with a balanced ledger posting and notice. The step-up is a debt-side pricing change (Stage 7), the fee fires once per year, and the cure window is effectively one day.
