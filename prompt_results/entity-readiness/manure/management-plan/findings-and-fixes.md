# Findings and fixes — MMP

All findings source-verified; fixes are proposals only. No source file modified.

## F-11 [Medium] Cadence view and overdue-penalty helper have no callers

- Evidence: `engine/manure-storage.ts#mmpCadenceView:773-846` and `#mmpOverduePenaltyCents:849-854`; grep shows the only caller chain is the two functions calling each other, while live enforcement is the separate `compliance.ts#sweepMmpDeadlines:562` called at `finance/lending-night.ts:124`.
- Fix: call `mmpCadenceView` from `buildObservation` and replace the duplicated penalty loop in `sweepMmpDeadlines` with the shared view (or delete the dead helper).
- Positive regression: observation publishes `unpaidDueYears`, `overdueYears` and `overduePenaltyCents` matching the Night sweep.
- Negative regression: a paid-through year is excluded from both view and sweep.

## F-01 [High] Storage facilities do not contribute MMP animal units

- Evidence: `manure-storage.ts#registerManureFacility:233-280` writes only `manureStorage`; `manure-management.ts#manureManagementStatus:73-114` computes AU from `compliance.manureFacilities`/`housings`; no `manureStorage` reference exists in `manure-management.ts`.
- Fix: introduce one AU authority that includes registered storage design capacity and consume it in both functions.
- Positive regression: a facility over 500 AU flips status to `mmp_required` and quotes 25,000¢.
- Negative regression: below threshold status is `safo_exempt` and filing returns `PREREQUISITE`.

## F-09 [Medium] MMP due dates and fines absent from observation; notices unmapped

- Evidence: grep of `observe.ts`/`observe-views.ts` for `mmp` returns none; `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` lacks `MMP_ANNUAL_UPDATE_LATE` and `CONSTRUCTION_REVIEW_OVERDUE`; only rejection payloads carry `statusTool:'get_mmp_status'` (`tools/registry/compliance.ts:80-242`).
- Fix: add MMP cadence fields to `buildObservation` and map the two notice codes to `get_mmp_status` / `file_report`.
- Positive regression: after an anniversary passes, the agent sees the due fee and `file_report` as enabling tool.
- Negative regression: a current plan produces no overdue alert.

## F-15 [Medium] Enforcement and submission are honestly provisional but incomplete

- Evidence: `manure-management.ts:164-167` returns `annualUpdateEnforcement:'unconfigured'`, `feeCollection:'implemented_provisional_simulation_only'`, `filingWorkflow:'simulation_recorded_unverified'`, `externalSubmission:'not_performed'`; `MMP_CALIBRATED_FRAMEWORK.syntheticNThresholdEnforcement:'disabled'` at `:45`.
- Fix: either implement the named enforcement hooks or rename the published labels so agents are not advertised an enforcement that does not exist.
- Positive regression: status fields match the actual enforcement behavior after implementation or relabeling.
- Negative regression: no agent can claim an external filing occurred.

## F-07 [Medium] Compliance fees absent from NAV

- Evidence: `manure-storage.ts`/`tools/registry/compliance.ts` post fees to `professional_fees`/`cash`; `scoring.ts#navCore:722-743` has no MMP/compliance bucket.
- Fix: add a compliance-liability bucket for unpaid arrears and a prepaid-filing bucket retained through `recordsRetainedThroughYearIndex`.
- Positive regression: an unpaid due year appears as a NAV liability once.
- Negative regression: filing removes the liability without double counting.

## F-04 [Medium] Winter/setback gates are caller-overridable

- Evidence: `tools/registry/manure.ts:397-540` with caller `emergencyDnrVariance`/`waterClass`/mitigation flags; `manure-application.ts:239`.
- Fix: state-issue variances and field-derived class/mitigation; echo ignored args.
- Positive regression: recorded variance lifts the efficacy cut.
- Negative regression: bare boolean variance is ignored with violation intact.

## F-02 [Critical] Manure lot resale double-credits cash

- Evidence: `manure-storage.ts#haulManure:525-567` pays at sale and mints a lot; `tools/registry/manure.ts#sellBulkLot:104-116` credits again without cost basis.
- Fix: post inventory cost of sales or reject resale with registered `ALREADY_SETTLED`.
- Positive regression: one sale pays once.
- Negative regression: second sale returns registered code, cash unchanged.

## F-03 [High] Application double-debits storage mass

- Evidence: `manure.ts#applyManure:612` and `manure-storage.ts#appliedTodayKg:346-359` + `:377`.
- Fix: single drawdown owner.
- Positive regression: 1,000 kg application reduces total level by 1,000.
- Negative regression: zero-generation double application never yields negative level.

## F-16 [Low] No scouting view of MMP standing

- Evidence: `scout_field` (`field-work.ts:403`) and `scout_wildlife` (`wildlife.ts:28`) do not expose plan state; `get_mmp_status` is the only status tool.
- Fix: add MMP standing to scouting or document `get_mmp_status` as the status authority.
- Positive regression: scouting reports filing status and due day.
- Negative regression: no plan yields `safo_exempt`, not a fault.
