# Stage 03 — Flat revenue and settlement — biogas digester

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: flat `BIOGAS_REVENUE_IS_FLAT` and payment from state record | `engine/diversified-enterprises.ts:296,999-1014,1055-1058` |
| source-verified: once-per-year guard `ALREADY_SETTLED` | `engine/diversified-enterprises.ts:1012-1014` |
| source-verified: no digester before settlement → `PRECONDITION_FAILED` + `build_digester` | `engine/diversified-enterprises.ts:1003-1011` |
| source-verified: no caller amount/KWh argument in handler signature | `engine/diversified-enterprises.ts:999-1002` |
| source-verified: cash debit + other_income credit posted once | `engine/diversified-enterprises.ts:1018-1034` |

## Full implementation trace

**Public tool/action.** `settle_biogas_revenue` via `tools/registry/diversification.ts` (invoke near `:394`); the handler takes only `(state, clock)`.

**Registration/availability.** Phase `M/A/E`; reachable only when a digester exists and the current year has not been settled. The status tool names `settle_biogas_revenue` as the next enabling tool (`diversification.ts:596-599`).

**Handler → engine mutation.** Reads `digester.annualRevenueCents` from the persisted record (minted at build from `DIGESTER_ANNUAL_REVENUE_CENTS`), posts an equal cash-debit / other-income-credit pair, and stamps `lastSettledYearIndex = clock.yearIndex`. A second call in the same year returns `ALREADY_SETTLED` with no postings. The digestate lot is minted in the same settlement (Stage 04).

**Scheduler/Night.** Year stamp is carried across ticks; no Night re-payment path exists.

**Persisted state/invariants.** `lastSettledYearIndex`, `ledger`, `finance.cashCents`, `inventory`; integer cents throughout.

**Observation/alert.** Result data publishes `flatRevenue`, `annualRevenueCents`, `feedstockHead`, `digestateKg`, `digestateValueCents`; status publishes `lastSettledYearIndex` and `settlementDueDay:365`.

**Ledger/NAV/settlement.** Cash and revenue post exactly once per year; NAV delta is handled at Stage 05. Note the observation-field mislabel at Stage 06 is a disclosure defect, not a second payment.

## Conclusion

Flat cash is state-derived, once-yearly and caller-proof. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
