# Stage 2 — Trigger: is bankruptcy surfaced when `bankruptcyReason` fires?

Status: **WORKS (single authority) / PARTIAL (surfacing)**

## The contract

`lat.md/finance.md#Obligations, tax, and bankruptcy` says the gate has a single authority "so snapshots, dispatcher,
and scoring cannot disagree on why a run failed", and that `bankruptcyReason` returns "the first applicable reason in a
fixed order: `loan_default`, `payment_failure_cascade`, `insolvent` after three negative-NAV days, or
`persistent_negative_cash` after five days below -200,000 cents with debt at the operating line; null means solvent."

## The implementation

`bankruptcyReason` (`src/farmbench/engine/scoring.ts:1786-1806`) is a pure predicate over four persisted fields:

| Reason | Field | Producer |
|---|---|---|
| `loan_default` | `finance.defaultedLoanId` | `serviceDueTermLoans` (`src/farmbench/engine/finance.ts:641-700`, set at 682-698) |
| `payment_failure_cascade` | `finance.mandatoryPaymentFailure` | `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts:169-192`) from the Night candidate set in `obligations-night.ts` |
| `insolvent` | `finance.insolventDays >= 3` | `covenantsNight` (`lending-night.ts:180-181`) |
| `persistent_negative_cash` | cash < -200,000 and debt >= operating line and `negativeCashDays >= 5` | `covenantsNight` (`lending-night.ts:176-179`) |

`isBankrupt` (`scoring.ts:1040-1043`) is exactly `bankruptcyReason(state) !== null`.

## Live callers (single authority holds)

- `endPhase` (`src/farmbench/engine/facade.ts:336-338`) freezes the tick when bankrupt.
- `snapshot`/`navSnapshot` (`src/farmbench/engine/facade.ts:396-402, 431-439`) select the forced basis.
- `buildObservation` (`src/farmbench/engine/observe.ts:4400`) selects the forced terminal mark.
- Dispatcher guard and terminal tool filter (`src/farmbench/runner/dispatcher.ts:1285, 1718-1726`).
- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1299`).
- `forcedWindowDeadline` (`src/farmbench/engine/scoring.ts:1834`), consumed by `buildObservation` (`observe.ts:4287`).
- `get_insolvency_status` (`src/farmbench/tools/registry/finance.ts:1786`).
- Scripted loops that stop on bankruptcy (`src/farmbench/runner/scripted.ts:561`, `scripted-day-loop.ts:697`, `dispatcher-scripted.ts:89`, `lifecycle-drivers.ts:1399, 1431, 1704`).

No second predicate re-derives bankruptcy from different fields, so the docs' single-authority claim holds.

## Surfacing

- `get_insolvency_status` (`src/farmbench/tools/registry/finance.ts:1775-1820`) returns `insolvent`, `reason`,
  `navCents`, `liquidationOrder`, `recoveredCents`, `dischargedCents`, `remainingDebtCents`, `payoutCents` and
  `advisoryOnly: true`. See stage 5 for the NAV-basis defect in this view.
- `get_credit_status` (`finance.ts:1262-1495`) publishes `defaultedLoanId` (1469) and credit decision fields, but no
  bankruptcy reason and no terminal-blocked flag.
- `get_lender_status` (`finance.ts:1500-1773`) publishes `enforcementActive` (1764-1767), which folds a defaulted loan
  in, but again no bankruptcy reason.
- The observation does not publish the reason at all (stage 1, BT-07).

## Verdict

The trigger and its authority are sound: every consumer of "is this run bankrupt?" uses the same function. What is
partial is the *disclosure*: only one read-only tool names the reason, while the observation, prompt, credit and lender
views do not. The freeze itself is examined in stage 3.
