# Stage 7 - Outcome and repeatability

Run the defensive loop through day 365, including a denied/late claim and an unmitigated
incident, then check solvency, result-code reachability, invariant durability and a second
policy/claim cycle. Technical support is reported separately from economic survival.

Header: seed `--seed 1` (probe convention), ruleset `realism_v1`, opening `standard`,
horizon 365 days / 1,460 ticks. Probe status: **not re-probed** (source-only audit).
No terminal state, score or profit figure was measured.

## The defensive year as the source permits it

| Day/window | Agent action | What the source guarantees | What it does not |
|---|---|---|---|
| 1-15 | `file_report` `insurance_sales_closing`; `enroll_insurance` | The filing is recordable and, if on time, satisfies `coverageVoidForFilings`. | The deadline is not in the deadline wall; after day 15 the filing is late forever. |
| 1-74 | `enroll_insurance` (crop policies), `enroll_non_crop_policy`, `file_acreage_report` | Policies and reports persist; caller overrides echoed. | No bound on insured acres or policy count; no farm-acre cross-check on filed acreage. |
| 137 | Acreage report cutoff | Late filing refused by the tool. | Missing report voids coverage at settlement and blocks claims and disaster aid. |
| Any event day | `get_events`, `claim_prevented_planting`, `report_crop_loss` | Event/coverage/day gates are enforced; PP pays same Night; a loss is recorded with an adjuster hold. | PP acres are not tied to land, the crop may still be planted, and the loss day is caller-chosen. |
| 227 | Premium due | Premium is billed once, driving cash down. | Subsidy is applied twice. |
| 305-365 | Claims | Documents are state-derived; the Adjuster hold is 7 days. | An appeal window measured from an early loss day is already closed. |
| 365 Night | Settlement | Per-policy settlement, denial notices, fraud branch, recovery cap. | Multiple same-crop policies each pay; a total loss with no stand/harvest log pays zero; a prevented-planting year is labelled fraud; the sales-closing filing can void everything. |

## Denied/late claim path

1. `report_crop_loss` on day 200 with `lossDay` 200 (default) records `claimReportedDay` 200,
   adjuster hold to 207. If reported late (say the real loss was day 100 but the caller says
   200), `rmaClaimTimeliness` sees a timely report and the policy records
   `claimNoticeMet: true` (**F16-09**).
2. At day 365 Night, `insuranceSettlementNight` evaluates readiness. A hold not cleared or a
   missing document settles the policy as denied and writes `INSURANCE_CLAIM_BLOCKED` plus a
   denial notice.
3. The only recovery is `appeal_insurance_denial`, which requires a 60-day window from the
   **loss day**. For any loss before roughly day 305 the window closed before the denial
   existed; in a 365-day attempt there is no interactive phase after the day-365 Night at
   all (**F16-08**). The loop therefore fails at "recoverable".

## Unmitigated incident path

`open_incident` is free; ignoring it past `deadlineDays` charges one `losses`/`cash` debit
per missed deadline (containment-scaled), up to `MAX_UNMITIGATED_LOSSES` 4, escalating the
incident (`advanceIncidentsNight:621-734`). Each charge is once-keyed by incident and
deadline, so a replay cannot double-charge and a dropped marker heals from the ledger. Cash
can go negative; the operating-line pass and the covenant/insolvency tail then decide
whether the run fails. The bankruptcy gate (`bankruptcyReason`) blocks further mutations,
keeps reads and `reflect`, and `endPhase` returns a bankrupt run unticked
(`facade.ts#endPhase`), so the run cannot spin.

## Second policy/claim cycle

- A second crop policy on the same crop: accepted and settles again (**F16-04**) - the
  cycle "works", but duplicates the indemnity.
- A second prevented-planting event: refused by the shared `pp_claimed:` acreage pool and
  per-policy pool (`insurance.ts:864-888`) - correct by design.
- A second non-crop claim: accepted per incident with no annual aggregate (**F16-06**).
- A second incident loss deadline: charged once per deadline up to four - correct.
- A second year (multi-year run): policies need renewal; claim fields and `pp_*` keys are
  year-scoped; non-crop lapse/re-enroll is year-scoped; incident alerts lose the year
  (**F16-14**).

## Result-code reachability

Codes emitted by the audited handlers were checked against
`src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (source-verified):
`UNKNOWN_POLICY`, `DEADLINE_PASSED`, `UNSUPPORTED_CROP`, `ALREADY_FILED`,
`PRECONDITION_FAILED`, `MISSING_DOCUMENT`, `INSURANCE_CLAIM_LATE`, `INSURANCE_CLAIM_FILED`,
`INSURANCE_CLAIM_BLOCKED`, `INVALID_ACRES`, `ACREAGE_REPORT_MISSING`, `UNLINKED_EVENT`,
`APPEAL_DENIED`, `LOT_REFUSED`, `CLAIM_DENIED`, `NO_LOSS_RECORD`, `INVALID_AMOUNT`,
`NO_FILING`, `DISASTER_PREREQUISITE_MISSING`, `FUNDS_EXHAUSTED`, `RATES_PENDING`,
`ALREADY_PREAPPROVED`, `UNKNOWN_PROGRAM`, `FIELD_PRACTICE_INELIGIBLE`, `ALREADY_ENROLLED`,
`ALREADY_SETTLED`, `INSURANCE_APPEAL_GRANTED`, `ACREAGE_SPOT_CHECK_FAILED` are registered.

Notice-only codes (`INSURANCE_COVERAGE_VOID`, `NON_CROP_LAPSED`, `PREVENTED_PLANTING_PAID`,
`PREVENTED_PLANTING_DUPLICATE`, `PREVENTED_PLANTING_CLAIM_MISSING`,
`PREVENTED_PLANTING_ACRES_PLANTED`, `FSA_DOCUMENTS_INCOMPLETE`, `FSA_PAYMENT_WITHHELD`,
`ARC_BENCHMARK_INVALID`, `FSA_BENCHMARK_MISSING`) are state notices, not tool result
codes; the dispatcher only narrows `result.code`. Several of them have no entry in
`NOTICE_TOOL_BY_CODE`, so they reach the inbox without an enabling tool (Low, see F16-07).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | registry entries for every stage tool; `TOOL_BY_NAME` duplicate guard | source-verified |
| Reachable | mixed | phase `*`/`M/A/E` entries, no availability predicates; the sales-closing filing is reachable only through `file_report` | source-verified |
| Executed | pass (static) | handler → engine mutation traced for every stage tool | source-verified |
| Effective | mixed | real mutations for upkeep/payroll/FSA/incidents/aid; contradicted for appeal reachability and claim validity | source-verified |
| Observable and recoverable | mixed | status tools and alerts exist; appeal recovery unreachable | source-verified |
| Settled and durable | mixed | once keys and invariants; multi-policy and PP double settlement | source-verified |
| Repeatable and economical | not established | no 365-day run executed; source arithmetic shows mints dominate | not re-probed |

## Outcome

- **Technical support: partially functional.** The loop can run and settle without a known
  harness fault on the audited paths, but the recover-from-denial capability is not
  reachable inside the horizon and several settlement branches misclassify legitimate
  defensive outcomes.
- **Economic survival: not established.** No runtime attempt was made. Source arithmetic
  shows the risk-management products are heavily net-positive in expectation (prevented
  planting pays ~32× the gross premium per acre even before the unbounded-acreage and
  double-dip issues), so any measured persona profit would say more about the mints than
  about defensive skill. A fair "end solvent and turn a small profit" claim cannot be made
  from this audit.

## Findings

All findings of this stage are the ones already listed; the outcome-specific ones are
**F16-04**, **F16-05**, **F16-06**, **F16-08** and **F16-10**.
