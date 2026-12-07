# Stage 5 - Payment and provenance

**Verdict: Partially functional.**

One payment posts to a receivable and settles once in `grantReceiptsNight`, and the
amount is state-derived, but the "eligible cost" is synthesized from acres × the rate cap
rather than actual practice cost, the payment lag is the band minimum rather than the
calibrated midpoint, and a second EQIP application in the year is blocked by self-conflict.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | payment computation | `engine/programs.ts:631-646` | source-verified |
| Executed | eqip eligible cost = acres × rate | `programs.ts:563-570` | source-verified |
| Executed | share 50%, capped at acres × rate | `programs.ts:146`; `engine/programs.ts:635-643` | source-verified |
| Executed | caller cost ignored/reported | `programs.ts:557-562` | source-verified |
| Executed | lag = band minimum 60 | `programs.ts:141`; `calibrated-finance.ts:355-356` | source-verified |
| Executed | calibrated lag midpoint is 90 | `calibrated-finance.ts:339-344` | source-verified |
| Executed | scheduled grant settled once | `programs.ts:632-670`; `transfers-night.ts:224-287` | source-verified |
| Executed | second eqip application self-conflicts | `engine/programs.ts:82`, `programs.ts:545-556` | source-verified |
| Effective | pool cap | `programs.ts:144`, `:583-584`; `engine/programs.ts:616-627` | source-verified |
| Exposed | `allocateExtendedPrograms` has no source caller | `engine/programs.ts:649-696` (grep: only definition) | source-verified |

## Trace

- **Public tools**: `apply_grant`, `apply_eqip_preapproval`.
- **Handler**: computes `eligibleCostCents` and calls `evaluateExtendedProgram`
  (`programs.ts:563-604`).
- **Engine mutation**: posts the receivable and schedules `grant_payment`
  (`programs.ts:632-670`).
- **Scheduler/Night**: `grantReceiptsNight` pays due items and removes them
  (`transfers-night.ts:232-285`), composed at `finance-system.ts:186`.
- **Persisted state**: `programsState.applications/funds`, `scheduled`.
- **Observation**: payment math fields (`programs.ts:673-693`).
- **Ledger/NAV**: `receivables` debit / `gov_payments` credit, then `cash` debit /
  `receivables` credit.

## Notes

- Payment = `min(acres × 3800 × 0.5, acres × 3800) = acres × 1900` cents; the per-acre cap
  never binds because the eligible cost equals the cap.
- `advertisedPaymentCents` (`programs.ts:683-685`) reports the pre-share cap, not the
  actual payment; `paymentBasis` (`:686-687`) explains the formula.
- Because `programStackingConflict('eqip','eqip')` is true (`engine/programs.ts:82`), a
  second field's application in the same year is refused with `PROGRAM_CONFLICT`, so the
  program is not repeatable within a season.
