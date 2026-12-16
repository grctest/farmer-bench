# Stage 5: Payment and provenance

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `apply_grant` derives the share; no caller amount | `programs.ts:800-805`, `:963-986` |
| Reachable | Preapproval, practice work or recorded cost, no prior payment | `programs.ts:898-961` |
| Executed | `evaluateExtendedProgram` → `extendedProgramPaymentCents` | `programs.ts:998-1020`; `:629-644` |
| Effective | `min(eligibleCost × 50%, acres × rate)` | `programs.ts:1135-1138` |
| Observable | `costBasis`, `costBasisIsFallback`, `advertisedPaymentCents`, `reimbursementLagDays` | `programs.ts:1107-1139` |
| Settled | Receivable + gov-payment revenue; `grant_payment` scheduled at `dueDay` | `programs.ts:1044-1074`; `transfers-night.ts:270` |
| Repeatable | `eqip_paid:<year>:<field>:<practice>` plus `eqip:<field>:<practice>:<year>` claim key | `programs.ts:222-305`, `:942-960` |

## Trace and notes

- **F-04 (High):** the eligible-cost basis is over-broad. `practiceWorkOrderIds` is every completed work order on the field with no practice filter (`programs.ts:823-831`), and `eqipWorkOrderCostCents` sums every expense debit whose memo mentions any of those ids (`:362-390`). A harvest or spray order therefore both satisfies the "practice work" gate and inflates the 50% share (bounded by the per-acre cap). The prompt's EQ-02/EQ-04.
- **F-05 (Medium):** `definition.paymentLagDays` is the calibrated **minimum** (`programs.ts:147`; `calibrated-finance.ts:336-341`), while `eqipReimbursementLagDays()` publishes the band midpoint. The paid lag and the advertised lag diverge. The prompt's EQ-01.
- **F-06 (Medium):** `allocateExtendedPrograms` (`programs.ts:647-679`) has no production caller; the live pool is tracked in `programsState.funds[baseProgram]` (`programs.ts:996-997`, `:1090-1093`), so the allocator's ordering/exhaustion semantics are advisory only. The prompt's EQ-07.
- **F-07 (Low):** `fieldInfrastructureServiceFactor` is exported but no EQIP path reads it (`programs.ts` has no caller); practice condition comes from completed work orders and booked expenses. The prompt's EQ-05.
- The `program_practice_cost:` marker read by `eqipPracticeCostCents` (`programs.ts:310-330`) has no writer in current source, so the `state_bound_practice_cost` basis is unreachable.
- Payment posts as a receivable immediately and cash at the due day, not as a single cash posting after the lag.

Findings: F-04, F-05, F-06, F-07, F-08.
