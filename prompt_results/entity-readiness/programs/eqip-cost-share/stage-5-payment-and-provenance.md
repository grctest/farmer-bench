# Stage 5: Payment and provenance

Verdict: **Partial** · Evidence class: **source-verified**.

Frame: seed 7, `standard`, default opening, 365-day horizon (recorded only; no dispatcher probe). The payment formula and once-settlement are proved from source arithmetic and ledger keys; no seeded run was executed.

## Evidence matrix

| Gate | Status | Evidence | Exact source symbol |
|---|---|---|---|
| Exposed | Pass | Only `apply_grant` derives and posts the EQIP share; no caller-declared amount reaches settlement. | `registry/programs.ts:792-1155`, `:803-808` |
| Reachable | Pass | Requires preapproval key, a completed work-order id **or** a recorded practice-cost marker, no prior payment, acres ≤ field acres, and no conflict. | `registry/programs.ts:843-965` |
| Executed | Pass (confirmed) | `evaluateExtendedProgram` → `extendedProgramPaymentCents`; a `grant_payment` scheduled item is created; `grantReceiptsNight` settles it once with a ledger once key. | `src/farmbench/engine/programs.ts:1001-1023`, `#extendedProgramPaymentCents:655-670`; `registry/programs.ts:1047-1077`; `engine/finance/transfers-night.ts#grantReceiptsNight:260-326` |
| Effective | **Fail** | `resolveEqipCostBasis` prefers a state-bound practice cost, then `eqipWorkOrderCostCents` over **all** completed work orders on the field (no practice filter), then a flagged calibrated fallback. The state-bound basis has no writer. | `registry/programs.ts#resolveEqipCostBasis:398-439`, `#eqipWorkOrderCostCents:359-384`, `:826-834`; `src/farmbench/engine/programs.ts#programPracticeCostKey:212-226` |
| Observable | Partial | Returns `paymentCents`, `costBasis`, `costBasisIsFallback`, `costBasisNote`, `advertisedPaymentCents`, `paymentBasis`, `dueDay/dueYearIndex`, `reimbursementLagDays`; due day also appears as a scheduled deadline. Lag authority is split (EQ-01). | `registry/programs.ts:1110-1154`; `engine/observe-alerts.ts#scheduledDeadline:545-572` |
| Settled | Pass | Receivable debit / `gov_payments` credit at application; cash debit / receivables credit at the due day, guarded by `settlement:grant:<item.id>:<yearIndex>`; item removed from `scheduled`. `dueYearIndex` carries across the year boundary. | `registry/programs.ts:1047-1077`; `transfers-night.ts:268-324`; `engine/finance-system.ts:174` |
| Repeatable | Pass | `eqip_paid:<year>:<field>:<practice>` in funds plus `eqip:<field>:<practice>:<year>` in applications; second same-year claim returns `ALREADY_APPLIED`; a different field/year is allowed. | `registry/programs.ts#eqipPaidKey:224-230`, `#eqipClaimKey:233-239`, `#eqipAlreadyPaid:293-309`, `:944-964`, `:1096-1104` |

## Complete trace

| Element | Value | Symbol |
|---|---|---|
| Public tool | `apply_grant` (`program_id: eqip`), read via `get_programs` and observation deadlines | `registry/programs.ts:502`; `registry/observe.ts:1301`; `engine/observe-alerts.ts:564` |
| Handler | EQIP branch: gates → cost resolution → `evaluateExtendedProgram` → schedule → ledger → marker write | `registry/programs.ts:792-1155` |
| Mutation | `programsState.applications += eqip:<field>:<practice>:<year>`; `programsState.funds.eqip = poolRemainingAfterCents`; `funds.eqip_paid:<year>:<field>:<practice> = 1`; `scheduled += grant_payment`; `ledger` receivable posting | `registry/programs.ts:1078-1108` |
| Night caller | `grantReceiptsNight` in the finance Night chain (once per due day, once per item per year) | `engine/finance-system.ts:174`; `engine/finance/transfers-night.ts:260-326` |
| Observation | Claim data (`costBasis*`, `paymentBasis`, `dueDay`, lag); `scheduledDeadline` names `get_programs` as enabling tool; `programHints` points EQIP entries at `get_programs` | `registry/programs.ts:1110-1154`; `engine/observe-alerts.ts:545-572`; `engine/observe-views.ts:1695-1705` |
| Ledger effect | At apply: `receivables` debit / `gov_payments` credit. At due day: `cash` debit / `receivables` credit. Once key prevents double posting. | `registry/programs.ts:1061-1077`; `transfers-night.ts:281-298` |
| Evidence class | source-verified | all of the above |

## Notes

- Payment formula (source-verified): `round(min(eligibleCostCents × 50%, acres × 3800))`, where `eligibleCostCents` is `stateBoundCostCents ?? eligibleCostCents` (`src/farmbench/engine/programs.ts#extendedProgramPaymentCents:655-670`). A caller `eligibleCostCents` is echoed as ignored for EQIP and the resolver overwrites it (`:966-985`).
- Confirmed live (post-remediation note): `evaluateExtendedProgram` returns the documented rejection codes (`INVALID_APPLICATION`, `DEADLINE_PASSED`, `PROGRAM_CONFLICT`, `PRACTICE_BEFORE_APPROVAL`, `CONSERVATION_NONCOMPLIANCE`, `PREAPPROVAL_REQUIRED`, `FUNDS_EXHAUSTED`, `CALLER_COST_REJECTED`) at `engine/programs.ts:583-644`; `apply_grant` writes the state-bound `eqip:<field>:<practice>:<year>` record and `grantReceiptsNight` settles it once. These are **not** re-reported as open.
- **EQ-02 (High):** `practiceWorkOrderIds` is every `status === 'complete'` order on the field (`:826-834`) and `eqipWorkOrderCostCents` sums every expense-account debit whose memo mentions any of those ids (`:359-384`). Unrelated work (e.g. harvest, spray) both satisfies the work gate and inflates the cost basis; the 50% share is then paid on it (bounded by the per-acre cap).
- **EQ-01 (Medium):** paid lag is `reimbursementLagMinDays` = 60 (`registry/programs.ts:149`) while `eqipReimbursementLagDays()` returns midpoint 90 and is dead (`calibrated-finance.ts:336-341`). No live readout currently publishes the midpoint; the defect is dual authority, not a live readout divergence.
- **EQ-04 (Medium):** `allocateExtendedPrograms` (`engine/programs.ts:673-705`) is not called by any production path; the live pool is `programsState.funds[baseProgram]` read/written directly in the handler (`:999-1000`, `:1093-1095`). Its ordering/exhaustion semantics are advisory only.
- **EQ-05 (Low):** `fieldInfrastructureServiceFactor` (`engine/infrastructure-service.ts:210-233`) is called only by `applyInfrastructureServiceDerates` (`:248`); no EQIP path reads it. Practice condition is judged solely from completed work orders and booked expenses.
- **EQ-08 (Low):** `program_practice_cost:` markers are written by no tool in current source; `eqipPracticeCostCents` (`registry/programs.ts:311-332`) can therefore never return a non-null value, yet the tool description advertises "a recorded practice cost on the field" as an alternative path (`:511`).
- **Historical:** prior F-04, F-05, F-06, F-07, F-08 are re-confirmed as EQ-02, EQ-01, EQ-04, EQ-05, EQ-08 with the EQ-01 re-scoping noted above.
