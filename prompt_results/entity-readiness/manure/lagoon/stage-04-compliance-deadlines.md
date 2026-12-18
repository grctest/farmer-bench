# Stage 4 — Compliance and deadlines (`lagoon`)

**Verdict: Pass.** **Evidence class: source-verified** (no runtime probe).

The 500 AU MMP duty and the 1,000 AU construction-review duty both apply to a lagoon: registered storage capacity is converted to AU and folded into `manureManagementStatus().effectiveAnimalUnits`, which is what filings persist and what the Night sweep checks.

## Evidence matrix

| Gate | Status | Exact evidence |
|---|---|---|
| MMP threshold live | Pass | `MMP_ANIMAL_UNIT_THRESHOLD = 500` (`manure-management.ts:17`); `mmpApplicable` uses `> 500` (`:144-146`). |
| Construction-review threshold live | Pass | `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1,000` (`compliance.ts:574`); `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold = 1_000` (`manure-management.ts:65`); `mmpConstructionPermitRequired` uses `≥ 1,000` (`:148-150`). |
| Lagoon feeds AU authority | Pass | `manureStorageAnimalUnits` (`manure-management.ts:45-56`) = `round(Σ capacityKg × (1/beef manureKgPerHeadPerDay) × 100)/100`; added to `animalUnitCapacity` in `manureManagementStatus` (`:238-240`); `effectiveAnimalUnits = max(animalUnitCapacity, herdAnimalUnits)` (`:249`). |
| Annual fee cadence live | Pass | `MMP_ANNUAL_FEE_CENTS_PER_AU = 15`, min 1,500¢, cap 50,000¢ (`manure-management.ts:21-25`); `mmpCadenceWindow` (`:98-142`); `mmpCadenceStatus` (`:152-180`); `mmpCadenceView` (`manure-storage.ts:1290-1360`). |
| Dated, non-destructive penalty | Pass | `sweepMmpDeadlines` (`compliance.ts:628-781`) posts `fines`/`cash` once per due year with `NOTICE-MMP-LATE-<year>` and `MMP_ANNUAL_UPDATE_LATE` code; penalty `min(45,000¢, round(fee × 10%))` (`:570-571,659-662`). |
| Actionable next tool | Pass | `noticeEnablingTool` maps `CONSTRUCTION_REVIEW_REQUIRED`, `CONSTRUCTION_REVIEW_OVERDUE`, `MMP_ANNUAL_UPDATE_LATE` → `file_report` (`observe-alerts.ts:4513-4519`); `file_report` has explicit branches for `mmp*` and `construction_review` (`tools/registry/compliance.ts:503-550`). |

## Complete trace

- **Public tool/action and schema.** `file_report` (compliance, M/A/E, order 34, `tools/registry/compliance.ts:483-489`), provider schema includes `report_type` (`input-schema-fallbacks.json` `tools.file_report`) and `year_index`/`yearIndex`; `get_mmp_status` (compliance, `'*'`, order 41, `:774-798`); `get_waste_status` (operations, `'*'`, order 40, `tools/registry/operations.ts:70-99`).
- **Registration/availability.** Both are single registrations and provider-visible; `file_report` requires an animal catalog at invoke time (`:70-77`).
- **Handler → engine mutation.** `file_report(report_type='mmp'|'mmp_initial'|'mmp_annual_update')` → `fileManureManagementPlan` (`:65-244`): refuses below threshold (`PREREQUISITE`), enforces initial-before-annual, computes `feeCents = 25,000 + status.constructionPermitFeeQuoteCents` for initial or `status.annualFeeDueCents` for update, checks cash, writes a dated `ManureManagementPlanFiling` with `animalUnitCapacity: status.effectiveAnimalUnits` and storage facility ids (`:186-208`), posts `professional_fees` debit / `cash` credit (`:209-216`), and stamps `lastAnnualFeePaidYearIndex` for updates (`:236-242`). `file_report(report_type='construction_review')` calls `recordConstructionReview` (`compliance.ts:610-620`) and is idempotent (`:531-549`).
- **Scheduler/Night caller.** `sweepMmpDeadlines` is invoked in the Night compliance sweep (registered in the standard system set; `compliance.ts:628-781`). It reads the persisted plan, not caller inputs: overdue years from `mmpCadenceWindow`, late fee per year, construction-review check marker keyed by year. A construction-review penalty of 25,000¢ posts once (`CONSTRUCTION_REVIEW_PENALIZED_KEY`, `:596,722-760`) 90 days after filing when no passed review exists; before 90 days a `CONSTRUCTION_REVIEW_REQUIRED` notice is emitted (`:761-776`).
- **Persisted state & invariants.** `ManureManagementPlanState` under `extendedSystems.compliance`; markers in `programsState.applications`. `assertManureManagementPlanState` (`state/manure-invariants.ts:295-320`) checks filing history consistency; record-retention stamp `recordsRetainedThroughYearIndex = yearIndex + MMP_RECORD_RETENTION_YEARS (5)` (`:159-171`). Invariants run per tick (`state/invariants.ts:200-201`, `tick.ts:116-118`).
- **Observation/alert.** `get_mmp_status` publishes full status including `constructionPermitReviewRequired`, `constructionPermitFeeQuoteCents`, `annualUpdateCadence`, `animalUnitCapacity` (`manure-management.ts:271-324`). `manureAlerts` publishes `manure:mmp_overdue` with `overduePenaltyCents` and `enablingTool: 'file_report'` (`manure-storage.ts:1225-1244`). `buildObservation.manureReadinessObservation` publishes MMP due flags and threshold (`observe.ts:3864-3873`).
- **Ledger/NAV settlement.** Filing fee debits `professional_fees` and credits `cash` once (`tools/registry/compliance.ts:209-216`); late penalties debit `fines` and credit `cash` once per year (`compliance.ts:663-707`); both recompute cash from the ledger. The filing fee exposure appears in NAV `obligations` while `recordsRetainedThroughYearIndex` has not passed (`scoring.ts:835-837`, `scoring-nav-helpers.ts:64-74`), and is reported as an audit bucket outside the NAV sums.
- **Exact source symbols.** `CONSTRUCTION_REVIEW_AU_THRESHOLD`, `recordConstructionReview`, `sweepMmpDeadlines`, `mmpConstructionPermitRequired`, `mmpCadenceStatus`, `mmpCadenceView`, `fileManureManagementPlan`, `noticeEnablingTool`.

## Note

Paying the MMP initial filing fee (which includes the $250 construction-permit charge at ≥ 1,000 AU) does **not** itself record a passed construction review. The agent must issue a second `file_report(report_type='construction_review')`. That requirement is stated in the `file_report` description (`:488`) and the notice enables `file_report`; this is verified and not scored as a defect, only noted as agent friction.
