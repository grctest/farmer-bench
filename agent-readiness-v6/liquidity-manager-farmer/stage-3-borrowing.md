# Stage 3: Borrowing — liquidity-manager-farmer

## Stage verdict

Partially functional (state-derived underwriting real; two self-attested gates open — source-verified)

## Scope

`borrow_operating_line`, `request_credit` term products and `request_emergency_micro`: rating/rate/cap, documents, covenant markers, lag, scheduled disbursement and caller-override rejection.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `borrow_operating_line`, `request_emergency_micro` (finance, M/A/E), `request_credit`, `record_credit_denial` (finance-credit, M/A/E) — single registered entries | source-verified |
| Provider schema / fallback / aliases | Handler reads `amountCents`/`amount`, `product`, `rating`, `primePct`, `newStorage`, `promotionalRateOffered`, `collateralId`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Phase/domain/external-labor gates plus schema validation; `request_credit` requires a whitelisted product and positive integer amount | source-verified |
| Handler | `finance.ts` invoke → `borrowOperatingLine`/`emergencyMicroLoanDrawCents`/`issueTermLoan`; `finance-credit.ts#request_credit` → `creditDecision` + scheduled `credit_disbursement` | source-verified |
| Engine mutation | `borrowOperatingLine` posts `cash`/`operating_loan` and updates debt; `request_credit` schedules a lag-delayed disbursement and stores the engine rate under `credit_<id>_rateBps` | source-verified |
| Scheduler / Night caller | `settleDueCreditDisbursements` in `interestAccrualNight` issues the term loan at the due day; no caller rating override reaches it | source-verified |
| Persisted state / invariants | `state.finance.debtCents`, `termLoans`, `scheduled` ids and `programsState.funds` keys are bounded and checked by `assertStateInvariants` | source-verified |
| Observation / alert | `get_credit_status`, `get_lender_status`, `buildObservation` deadlines disclose rating, borrowing base and pending disbursements | source-verified |
| Ledger / NAV / scoring | Draws post cash/debt once; term loans add `termLoanDebt` to NAV liabilities; `bankruptcyReason` gates terminal calls | source-verified |

## Positive path

An approved equipment-term request schedules a disbursement after the published lag; on the due day the Night pass issues a `CREDIT-` term loan at the stored rate; `borrow_operating_line` within derived headroom posts cash once.

## Negative / guard path

A caller `rating`/`primePct` is reported in `ignoredArgs`; an amount above `creditProductCapCents` is capped; rating D or missing denial returns `CREDIT_DENIED` with a recorded marker. `record_credit_denial` currently self-attests that marker.

## Exact source citations

- src/farmbench/tools/registry/finance.ts#borrow_operating_line#request_emergency_micro
- src/farmbench/tools/registry/finance-credit.ts#request_credit#record_credit_denial
- src/farmbench/engine/credit.ts#creditDecision#creditProductCapCents#commercialDenialOnRecord
- src/farmbench/engine/finance.ts#settleDueCreditDisbursements#borrowOperatingLine

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **H-34-3 (High)** — Self-attested commercial denial unlocks government-direct underwriting.
- **M-34-6 (Medium)** — `newStorage`/`promotionalRateOffered` prerequisites are caller-controlled.
