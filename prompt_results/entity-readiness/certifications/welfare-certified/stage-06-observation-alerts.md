# Stage 6 — Observation and alerts

## Scope

Verify status tools and `buildObservation` disclose the certification's current
status, due dates, eligible acres/crops, payment day and next enabling tool.

## Stage verdict

**Partially functional** (source-verified). Status, coverage, records and the
next enabling tool are available on `get_certifications` and the
`sales.certifications` slice; the welfare card omits the next tool and there is
no due date or alert for the annual record requirement (**CER-07**). There is
no "payment day": the premium is paid at sale, not on a calendar date.

## Evidence matrix

| Disclosure | Where | Evidence |
|---|---|---|
| Current status (derived from clock, not stored label) | `get_certifications`, `welfareCertificationView`, `sales.certifications` | source-verified (`certificationStatusFromState`, `certificationStatus`) |
| Premium %, fee/acre, audit chance, annual record requirement, transition years | all three surfaces | source-verified |
| Eligible products (9) and eligible crops (empty for welfare) | `get_certifications`, `sales.availablePrograms`, `welfareCertificationView.productIds` | source-verified |
| Eligible acres | not published (fee is on enrolled `acres`; no per-crop eligible-acre readout) | source-verified — part of **CER-07** |
| Processor outlets | `welfareCertificationView.processorOutlets` | source-verified |
| Per-herd welfare standing and premium multiplier | `welfareCertificationView.herds` (scores, band, meetsStandard, issues) | source-verified |
| `recordsComplete`, `recordCount`, `expectedRecords` | `welfareCertificationView`, `sales.certifications`, `get_certifications` | source-verified |
| Next enabling tool | `get_certifications.enablingTool` and `sales.certifications[].enablingTool`; **not** on the welfare card | source-verified — **CER-07** |
| Audit history (`lastAuditYearIndex`, `lastAuditPassed`, `lastAuditSkipped`) | `get_certifications` | source-verified |
| Audit schedule is seeded/not bookable | `get_certifications.auditSchedule` (`basis: 'seeded'`, `bookable: false`) | source-verified |
| Certification expiry deadline | `observe-alerts.ts` only when `expiresAt` is set (never written → dead) | source-verified — **CER-11** |
| Reinstatement deadline + `reinstate_certification` tool | `observe-alerts.ts` for any application with `suspendedUntilDay` (also after lapse) | source-verified — **CER-16** |
| Transition-completion deadline | only for `organic_transitional` in `observe-alerts.ts` (welfare is certified at enrolment so none needed) | source-verified |
| Withheld-premium notice | `resolveCertificationSale` notice `CERTIFICATION_PREMIUM_WITHHELD`, mapped to `apply_certification` | source-verified — **CER-14** |
| `get_programs` certification surface | absent (FSA/CRP only) | source-verified — **CER-15** |

## Full trace

- **`get_certifications`** (`certification.ts`, order 77, phase `*`, read-only):
  reads catalog definitions and `extendedSystems.certifications.applications`,
  emits `availablePrograms[]` and `certifications[]` with status, transitions,
  records, audit history, `auditSchedule`, `enablingTool`.
- **`buildObservation`** (`src/farmbench/engine/observe.ts`):
  - `observation.welfareCertification` from
    `observe-views.ts#welfareCertificationView` (category `welfare` row of the
    catalog, herd panel, product ids, processor outlets, `activationNote`).
  - `observation.sales.availablePrograms` / `observation.sales.certifications`
    from `observe-views.ts#buildSalesObservationSlices`; the slice sets
    `recordsComplete` and `enablingTool` from `certificationRecordsComplete`.
  - `observation.deadlines` from `observe-alerts.ts#namedDeadlines` (expiry,
    reinstatement) and notices carrying `CERTIFICATION_PREMIUM_WITHHELD`.
- **Persisted reads**: `extendedSystems.certifications`,
  `programsState.applications` (audit markers), `extendedSystems.compliance`
  (violations).
- **No mutation**: all observation tools are read-only.

## Gaps

1. No annual-record due date or alert; the welfare card does not name
   `log_certification_record` as the enabling tool.
2. No eligible-acre readout for the fee/proration basis.
3. The withheld-premium notice routes the agent to `apply_certification`.
4. Lapsed suspensions can leave a stale reinstatement deadline.
