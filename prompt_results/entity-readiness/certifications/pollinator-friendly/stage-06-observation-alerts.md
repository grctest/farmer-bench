# Stage 06 — Observation and alerts

**Verdict: Partially functional (`source-verified`).**
`buildObservation` publishes the certification desk (status, completeness, premium, fee, crop coverage, audit odds and expected records) at every phase, but the next-tool pointer is wrong for suspended/applying claims and the alert-to-tool map for withheld premium loops back to enrolment.

## Observation surface

`buildObservation` (`src/farmbench/engine/observe.ts:6014`) spreads `salesView` (built by `buildSalesObservationSlices`, `src/farmbench/engine/observe-views.ts:1574`) into `observation.sales`. The credentials slice is assigned unconditionally at `observe-views.ts:2529`; there is no phase gate.

| Observation field | Content | Evidence |
|---|---|---|
| `sales.credentials.availablePrograms[]` | `id`, `name`, `category`, `transitionYears`, `premiumPct`, `premiumCarryoverOnly`, `feeCentsPerAcre`, `auditProbabilityPct`, `annualRecordRequirement`, `eligibleCrops` (filtered by `certificationCoversCrop`), `eligibleProducts`, `reachableThisRun` | `source-verified` (`observe-views.ts:2382–2408`) |
| `sales.credentials.certifications[]` | `id` (application), `certificationId`, `name`, `status` (derived via `certificationStatusFromState`), `recordCount`, `expectedRecords`, `recordsComplete` (from `certificationRecordsComplete`), `cropIds`, `transitionYears`, `auditChancePct`, `transitionStarted*`, `transitionCertified*`, `transitionDaysRemaining`, `feeCentsPerAcre`, `premiumPct`, `enablingTool` | `source-verified` (`observe-views.ts:2412–2459`) |
| Audit visibility | `auditChancePct` only; the seeded firing day is deliberately not published (matches `get_certifications` `auditSchedule: { basis: 'seeded', bookable: false }`) | `source-verified` |
| Deadlines | `certification_reinstatement` named deadline when suspended (`observe-alerts.ts:979`); `certification_expiry` only if `expiresAt` (never set for pollinator); `transition_completion` only for `organic_transitional` | `source-verified` |
| Notices | A withheld premium emits `CERTIFICATION_PREMIUM_WITHHELD` on the sale outcome and state notices | `source-verified` |
| Opportunity | `visibleProfitOpportunities` has `sell_certified_produce` → `sell_direct` when a certified claim and saleable lot exist | `source-verified` (`src/farmbench/engine/profit-opportunities.ts:380`) |

**"Payment day":** there is no certification payment day. The premium is a percentage applied per eligible sale (`premiumPct`), not a calendar payment. The observation exposes the percentage, the fee and the audit chance; the record requirement is the next obligation.

## Gaps

1. **PF-04 (Low)** — `salesView` sets `enablingTool: recordsComplete ? 'get_certifications' : 'log_certification_record'` (`observe-views.ts:2458`). For a `suspended` or `applying` claim `recordsComplete` is false, so observation points the agent at `log_certification_record` instead of `reinstate_certification` (suspended) or `get_certifications` (applying). `get_certifications` computes this correctly (it requires derived status `certified` before proposing the record tool), so the two surfaces disagree.
2. **PF-05 (Low)** — `noticeEnablingTool('CERTIFICATION_PREMIUM_WITHHELD') === 'apply_certification'` (`observe-alerts.ts:5720`), but the corrective tool is `log_certification_record`; an agent following the alert hits `ALREADY_ENROLLED`.
3. The observation does not tell the agent which *field* work order may corroborate a record. With PF-01 there is no such field order anyway; after the fix a hint such as "completed work on <field> at <day>" would help.
4. No due date is published for the annual record requirement. This appears intentional (the audit is a seeded annual draw) but means the only feedback is the withheld reason on sale or a suspension notice, not an alert before the deadline.

## Evidence matrix

| Gate | Check | Evidence class | Result |
|---|---|---|---|
| Observable | Status shown before and after enrolment, at every phase | `source-verified` | Pass |
| Observable | Eligible crops listed for the program | `source-verified` | Pass |
| Observable | `recordsComplete`, `expectedRecords`, `recordCount`, `premiumPct`, `feeCentsPerAcre` shown | `source-verified` | Pass |
| Observable | Next enabling tool is correct in every state | `source-verified` | **Fail — PF-04** |
| Alert | Withheld-premium notice points to the enabling tool | `source-verified` | **Fail — PF-05** |
| Deadline | Reinstatement deadline published while suspended | `source-verified` | Pass (year bug noted in prior reports) |
| Audit | Firing day not leaked | `source-verified` | Pass |
