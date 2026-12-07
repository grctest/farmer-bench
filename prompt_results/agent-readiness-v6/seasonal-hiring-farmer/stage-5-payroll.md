# Stage 5 — Payroll

`pay_payroll` settling integer wages before the seven-day deadline, posting wages and covered-hand comp premium separately, preserving partial-payment state and avoiding duplicate charges; Night ageing, penalties, comp claims, withheld pay, obligations, reconciliation and retry.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `pay_payroll` once (`src/farmbench/tools/registry/labor-payroll.ts:19`), `set_workers_comp` (`:226`) |
| Reachable | Pass | phase `M/A/E` |
| Executed | Pass | validates amount in `(0, wagesPayable]`, union block, cash check (`labor-payroll.ts:27-109`) |
| Effective | Pass | wages debit `labor`, premium debit `insurance`, cash credit; accrual cleared exactly (`:110-167`) |
| Observable | Pass | `remainingPayableCents`, `premiumCents`, `coveredHands`, `reviewWithheldCents` (`:208-218`) |
| Settled | Pass | partial payments keep due-day/overdue state; full payment resets overdue and penalty high-water mark (`:191-199`) |
| Repeatable | Pass | no wages payable → `VALIDATION_ERROR`; no duplicate posting |

## Per-stage trace

- **Tool / schema:** `pay_payroll` (`amountCents` optional), `set_workers_comp`.
- **Registration / availability:** labor-payroll registry.
- **Handler:** payroll invoke (`labor-payroll.ts:25`).
- **Engine mutation:** workers' accrued pay, `wagesPayableCents`, ledger, cash, comp flag seam.
- **Scheduler / Night caller:** `payrollPenaltyNight` called from `src/farmbench/engine/finance-system.ts:175`; deadline notices (`labor-system.ts:1049-1076`).
- **Persisted state / invariants:** payroll due day/overdue days/penalty high-water mark; `assertFoundationSeams`.
- **Observation / alert:** `PAYROLL_NOW → pay_payroll` (`observe-alerts.ts:3350`).
- **Ledger / NAV:** wages and premium as separate ledger lines; payable is a NAV liability.
- **Source symbols:** `[[src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries]]`, `[[src/farmbench/engine/labour-management.ts#PAYROLL_DEADLINE_DAYS]]`, `[[src/farmbench/engine/labour-management.ts#payrollPenaltyCents]]`, `[[src/farmbench/engine/labour-management.ts#workersCompPremiumCents]]`, `[[src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight]]`.
- **Evidence class:** source-verified.

## Key observations

- Partial payment is supported and carried forward; the premium is priced on the covered share of this payment (`labor-payroll.ts:92-101`).
- Insufficient funds returns `INSUFFICIENT_FUNDS` without mutation, so retry after cash recovery is non-destructive.
- The penalty high-water mark resets only on full settlement (`:191-199`), avoiding silent exemption of a later late bill.

**Stage verdict: Fully functional** (source trace; runtime not re-probed).
