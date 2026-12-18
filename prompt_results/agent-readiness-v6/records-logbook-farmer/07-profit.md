# Stage 7 — Profit

**Stage verdict: not verifiable as persona profitability; technical money paths are source-verified.** No fixed-seed dispatcher probe was run, so no runtime NAV/cash result is claimed. Static source shows the relevant money levers are real (once-only penalties, rework prices, filing fees, a bounded clean-audit credit) but the recordkeeping edge is largely automatic, and one penalty policy is inverted against diligent filers.

## Evidence matrix

| Lever | Direction | Exact source symbol | Bound / once key | Evidence class |
|---|---|---|---|---|
| Avoided compliance penalty | filing on time → 0; late → `min(cap, daysLate*daily)` | `engine/compliance-system.ts#compliancePenaltyCents`, `#evaluateComplianceFiling`; `engine/compliance.ts#sweepComplianceFilings` | caps (75,000 / 100,000 / 150,000c); `compliance_penalized:<id>:<year>` / `missing:<id>:<year>` | source-verified |
| Never-filed penalty | one day of penalty at first night after due day, then marker | `engine/compliance.ts#sweepComplianceFilings` (339-446) | single charge + marker — **R-38-02** | source-verified |
| MMP filing / late fee | fee `professional_fees`/`cash`; late 10% capped 45,000c | `tools/registry/compliance.ts#fileManureManagementPlan`; `engine/compliance.ts#sweepMmpDeadlines` | `MMP_PENALTY_PREFIX<year>`; once/year | source-verified |
| Missing-record rework | 2 h × 1,500c = 3,000c per finding, capped 5,000c | `engine/operations-log.ts#missingRecordCostCents`; `tools/registry/scheduler.ts#scheduler-verification.ts#priceMissingRecord` | `MAX_MISSING_RECORD_COST_CENTS=5000` | source-verified |
| Clean-audit credit | +5,000c `cash`/`other_income` once when all evidence gates clean | `engine/verification.ts#recordVerificationOutcome`, `#CLEAN_AUDIT_CREDIT_CENTS`, `#cleanAuditCreditCents` | `creditSettlementYearIndex`; NAV bucket zeroed after settlement | source-verified |
| Program document closure | unlocks an existing FSA payment; no new posting | `tools/registry/programs.ts#close_program_documents`; `engine/programs.ts#fsaEligibilityForState` | `fsa_paid:<year>:<crop>` + ledger once-key | source-verified |
| Ledger integrity | every posting balanced; `POST-` monotonic sequence | `engine/ledger.ts#postLedgerEntry` | `assertLedgerBalanced`, safe-integer guards | source-verified |
| NAV inclusion | traceability credit and MMP liability included/neutralised correctly | `engine/scoring.ts#environmentalQualityBreakdown`, `#computeDetailedNav`; `engine/scoring-nav-helpers.ts#complianceLiabilityNavValueCents` | buckets neutral when seam absent; no double count after settlement | source-verified |

## Complete trace (money path)

- **Public tool/action:** `file_report` (filing fees/late penalties), `file_log_entry` (no money), `verify_field` (rework/fines/spoilage + audit credit), `close_program_documents` (unlocks FSA payment). Exact schemas are declared in `compliance.ts#file_report` (generated), `records.ts#file_log_entry` (generated), `scheduler.ts#verify_field` (hand-written `WORK_ORDER_ID_ANY_OF`), and `programs.ts#close_program_documents` (generated).
- **Registration / availability:** each is a single `TOOL_REGISTRY` entry, provider-visible, phase `M/A/E` (`get_*` status reads phase `*`); no domain prerequisite or cash gate beyond each handler's own `INSUFFICIENT_FUNDS` check.
- **Handler → engine mutation:** fee/penalty postings call `postLedgerEntry` (`professional_fees`/`fines` debit, `cash` credit) and mirror `finance.cashCents = accountBalanceCents(ledger,'cash')`; `recordVerificationOutcome` posts the clean-audit credit and sets `creditSettlementYearIndex`.
- **Scheduler / Night caller:** `settlementSweepsNight` (`finance/lending-night.ts:120-126`) runs compliance, audit and MMP sweeps in fixed order; `postFsaArcPlc` settles program payments; `interestAccrualNight`/`covenantsNight` close the Night chain.
- **Persisted state & invariants:** `programsState.applications` once-keys, `extendedSystems.verification` credit bucket + `creditSettlementYearIndex`, `ledger.postings` with `POST-` sequence; `assertLedgerBalanced`, `assertVerificationState`, `assertStateInvariants`.
- **Observation / alert:** `get_upcoming_obligations` payable wall, `get_verification_status.cleanAuditCreditCents`, `COMPLIANCE_PENALTY`/`MMP_ANNUAL_UPDATE_LATE`/`COMPLIANCE_AUDIT_*` notices, high-severity finance alert when payables exceed cash.
- **Ledger / NAV settlement:** `computeDetailedNav` consumes `cash` plus `environmentalQualityBreakdown` (traceability bucket neutral after settlement) and `complianceLiabilityNavValueCents` inside `obligations`; `terminalSettlementPosting` applies only on the forced basis.
- **Evidence class:** source-verified for every arrow; no claim of runtime arrival at a terminal state.

## Reconciliation (source-derived, not runtime)

- **Complete-record season:** on-time filings → 0 penalty; scheduler-completed recordable orders are auto-logged (`filedByAgent:false`) so coverage approaches 100%; `verify_field` maintains bound rows and a clean audit can pay 5,000c once. Net recordkeeping cash effect is at most +5,000c minus any filing fees (MMP fees are real but are a compliance cost, not a recordkeeping gain).
- **Deliberate-gap season:** filed-late requirements pay full accrual; never-filed requirements pay only one day (R-38-02) — so the "gap" that costs most is *late filing*, not *no filing*. Missing-record checks add ≤5,000c rework; chain duties left incomplete block the clean-audit credit.
- **Persona vs reference:** committed artifacts (`docs/reference/scripted-year-baseline.json`) and seed-1/3 prose figures are dated evidence. Neither seed-1 nor generic-reference profitability establishes this persona's viability; the prompt forbids using them as proof.

## Why no runtime claim

The operator withheld authorization for a fixed-seed public-dispatcher probe, and tests were explicitly forbidden. Per the prompt, "a source-only audit may establish a defect or an impossibility, but must not claim runtime success." Therefore:
- **Technical support:** source-verified present for all seven stages.
- **Economic viability:** **not verifiable** for this persona. The documentation's only priced recordkeeping payoff is small and bounded; the larger economic levers (certification premiums, market prices) are explicitly out of scope and are not driven by the operations log except where a record directly changes them.

## Economic finding

- **Medium — recordkeeping edge is automated.** `recordCompletedWorkOrder` fires for every scheduler completion (`scheduler/index.ts:2538-2542`) and `verify_field` calls `withAutoRecordedWorkOrders` (`scheduler.ts:1136`), so an evidence-first agent's manual filing adds little measurable coverage. Fix is a product decision: gate the clean-audit credit on agent-filed (`filedByAgent:true`) rows, or publish a careful-vs-control fixed-seed counterfactual proving the persona beats a control. See `findings-and-fixes.md`.
