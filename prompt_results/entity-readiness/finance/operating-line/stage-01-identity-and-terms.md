# Stage 1 — Identity and terms (`operating line`)

**Stage verdict: Functional (source-verified); prompt constants confirmed.**

| Gate | Evidence |
|---|---|
| Tools | `get_credit_status` (order ~23, phase `*`, action `get_credit`), `get_lender_status`, `borrow_operating_line`, `request_emergency_micro`. |
| Registration | Single entry each; `TOOL_REGISTRY` duplicate guard; finance tools are provider-visible. |
| Handler | `get_credit_status` derives rating from `creditRatingFromApplications`, decision from `creditDecision`, prime from `DEFAULT_PRIME_PCT`, rate from `creditRateBps` (`tools/registry/finance.ts:933-1021`). |
| Engine | `DEFAULT_PRIME_PCT = 8.0` (`engine/credit.ts:686`); `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` (`:78`); `creditRateBps` (`:677-686`); `creditRatePct` (`:187-205`). |
| Scheduler/Night | `interestAccrualNight` derives the line rate from prime + rating spread + step-up + package spread (`finance/lending-night.ts:78-85`). |
| State/invariants | Ratings/funds on `programsState`; money bounds in `invariants.ts`. |
| Observation | Status publishes `primePct`, `rateBps`, `borrowingBaseCents`, `nextDue`, `enablingTool`, `ignoredArgs`. |
| Ledger/NAV | No posting from reads; debt enters NAV liabilities through `computeNav`. |
| Symbols | `engine/credit.ts#DEFAULT_PRIME_PCT/#creditRateBps/#EMERGENCY_MICRO_LOAN_CAP_CENTS`; `tools/registry/finance.ts#get_credit_status`. |

**Evidence matrix:** terms catalog/state-derived — source-verified (`finance.ts:937-965,1013-1016`); caller `rating`, `product`, `amountCents`, `primePct` are ignored outside `whatIf` (`:965-988`) — source-verified.

**No finding at this stage.** **Regressions:** positive — status rate equals the nightly line rate for the same persisted rating; negative — a caller `primePct` outside `whatIf` appears only in `ignoredArgs`.
