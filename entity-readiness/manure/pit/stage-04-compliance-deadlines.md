# Stage 04 — Compliance and deadlines — manure pit

Gate classification: **Effective Partial (F-01, F-15)**; live penalty path is source-verified, pit-specific gate is absent.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_INITIAL_FILING_FEE_CENTS = 25,000`, `MMP_ANNUAL_FEE_CENTS_PER_AU = 15` | `engine/manure-management.ts:11-19` |
| source-verified: annual fee min 1,500 / cap 50,000 | `manure-management.ts:17-19`, `#manureManagementAnnualFeeCents:182-195` |
| source-verified: `manureManagementStatus` derives AU from catalog facilities + herds, **not** `manureStorage` | `manure-management.ts:73-114` |
| source-verified: live MMP late sweep with 10% penalty, 30-day grace, 45,000¢ cap | `engine/compliance.ts#sweepMmpDeadlines:562-652`, constants `:499-514` |
| source-verified: Night caller | `engine/finance/lending-night.ts:124` |
| source-verified: filing tool and charge | `tools/registry/compliance.ts#fileManureManagementPlan:60-245`, `file_report report_type:mmp` at `:466-470` |
| source-verified/absent: `mmpCadenceView` has no live caller beyond `mmpOverduePenaltyCents`, which itself has none | `engine/manure-storage.ts:773-854` |

## Full implementation trace

Public tool/action: `get_mmp_status` (read, phase `*`), `file_report` with `report_type:'mmp'` or `'mmp_annual_update'` (compliance, M/A/E).

Schema/registration: one entry each at `tools/registry/compliance.ts:450+` and `:665-685`; result codes `PREREQUISITE`, `ALREADY_FILED`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` all registered in `tools/tool-codes.ts`.

Availability: `fileManureManagementPlan` refuses below 500 effective AU with `statusTool:'get_mmp_status'`; requires animal catalog in context; annual update requires a due year and an initial filing.

Handler → engine mutation: computes initial fee 25,000¢ + construction-permit quote at ≥1,000 AU, or annual arrears; posts `professional_fees`/`cash`; writes `manureManagementPlan` with `initialFiledAt`, `anniversaryDayOfCropYear`, `filings`, `lastAnnualFeePaidYearIndex`, and publishes `submissionStatus:'simulation_recorded_unverified'`.

Scheduler/Night: `sweepMmpDeadlines` runs from `covenantsNight` in `finance/lending-night.ts:124`; posts a once-per-year `MMP_ANNUAL_UPDATE_LATE` fine and regulator standing hit, and a one-time 25,000¢ `CONSTRUCTION_REVIEW_OVERDUE` fine at ≥1,000 AU without a passed review.

Observation/alert: `get_mmp_status` returns classification `mmp_required|safo_exempt`, filing status, due-year indices and quote; the night sweep emits dated non-destructive notices. `buildObservation` publishes none of these.

Ledger/NAV/settlement: filing fee and late penalties are balanced ledger postings; cash recomputed from ledger.

Invariants: `state/manure-invariants.ts#assertManureManagementPlanState` validates plan shape and year stamps; `assertStateInvariants` calls it.

Evidence class: source-verified; no runtime probe.

## Conclusion

MMP deadlines are genuinely live with dated, once-only fines and an enabling status tool. The pit itself is **not** an MMP input: registering 100,000 kg of pit capacity changes no animal-unit figure, so the prompt's "a pit over the threshold" gate is not implemented. The separate `mmpCadenceView` penalty view is uncalled.
