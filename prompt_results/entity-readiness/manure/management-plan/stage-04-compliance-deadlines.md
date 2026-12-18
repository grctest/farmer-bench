# Stage 4 — Compliance and deadlines (`mmp`)

**Verdict: Partially functional.** Every published MMP deadline constant is live with an exact value, a missed annual update posts a specific, dated, non-destructive penalty once, and the notice carries an actionable `file_report` tool through the observation layer. Two gaps: the local-only filing workflow (MMP-M1) and the published `manure_storage` waste duty that is sampled/advertised but never charged (MMP-M2). No runtime probe was performed.

**Evidence frame:** seed `1`, `standard`, default opening, 365-day horizon (recorded). All current statements **source-verified**.

## Evidence matrix

| Gate | Claim / source symbol | Evidence class |
|---|---|---|
| Exposed | `get_mmp_status` (`tools/registry/compliance.ts:774-798`), `get_nmp_status` (`:697-750`), `file_report` (`:480-517`), `get_waste_status` (`tools/registry/operations.ts:70-124`) | source-verified |
| Reachable | Filing requires `mmpRequired`, a prior initial for updates, a due year, positive safe-integer fee, cash ≥ fee (`tools/registry/compliance.ts:78-158`); `FILING_AUDIT_DAY=330`, `CONSTRUCTION_REVIEW_AU_THRESHOLD=1_000` (`compliance.ts:573-577`) | source-verified |
| Executed | `sweepMmpDeadlines` (`compliance.ts:628-777`) called by `settlementSweepsNight` at `finance/lending-night.ts:126`; `mmpCadenceWindow` with 30-day grace (`compliance.ts:564-565,640`); `recordConstructionReview` (`:610-620`) | source-verified |
| Effective | `MMP_LATE_PENALTY_PCT = 0.1` (`compliance.ts:568`), `MMP_LATE_PENALTY_CAP_CENTS = 45_000` (`:571`), fee rebuilt from `MMP_ANNUAL_FEE_MIN_CENTS/MMP_ANNUAL_FEE_CENTS_PER_AU/MMP_ANNUAL_FEE_CAP_CENTS` (`:652-662`); annual fee `min(50_000, max(1_500, round(AU × 15)))` (`manure-management.ts:328-341`) | source-verified |
| Observable | `NOTICE-MMP-LATE-<year>` dated with penalty and code `MMP_ANNUAL_UPDATE_LATE` (`compliance.ts:688-698`); `NOTICE_TOOL_BY_CODE` maps it plus `CONSTRUCTION_REVIEW_OVERDUE|REQUIRED` to `file_report` (`observe-alerts.ts:4512-4515`); `complianceRequirements` publishes `mmp:annual_update` rows with `enablingTool: 'file_report'` (`compliance.ts:992-1010`) | source-verified |
| Settled | Late penalty posts `fines` debit / `cash` credit and resets cash from the ledger (`compliance.ts:663-687`); regulator reputation −2 (`:700-705`); stamp `mmp_penalized:<year>` prevents a second charge (`:647-648,707`) | source-verified |
| Durable | `mmpCadenceView` separates `overdueYears` (postable once) from `penalizedUnpaidYears` (visible, not re-fined) (`manure-storage.ts:1290-1360`); `lastAnnualFeePaidYearIndex` advances on a successful annual filing (`tools/registry/compliance.ts:236-242`) | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `file_report(report_type='mmp'|'mmp_annual_update'|'mmp_initial'|'construction_review')`, `phase 'M/A/E'`, domain `compliance`; `get_mmp_status`, `phase '*'`, read-only; `get_waste_status`, `phase '*'`, rejects a caller `day` and derives the due day from persisted `lastCollectionDay` (`tools/registry/operations.ts:80-115`).
- **Registration / availability predicate.** `get_mmp_status`/`get_nmp_status` provider-visible and phase-agnostic; `file_report` gated to M/A/E; no placeholder/shadow registration (duplicate names throw at `TOOL_BY_NAME` construction, `tools/registry.ts:908-917`).
- **Handler.** `fileManureManagementPlan`: `status = manureManagementStatus(state, catalog.animals)`; initial fee = 25,000¢ + construction permit quote; annual fee = `status.annualFeeDueCents` (sum over `annualFeeDueYearIndices`, safe-integer checked in `manure-management.ts:261-263`); appends an `MMP-INITIAL|ANNUAL-<year>-<n>` filing with `recordsRetainedThroughYearIndex = yearIndex + 5` and `submissionStatus: 'simulation_recorded_unverified'` (`tools/registry/compliance.ts:186-215`).
- **Engine mutation / Night.** `sweepMmpDeadlines` computes `mmpCadenceWindow(plan, clock, MMP_ANNUAL_UPDATE_GRACE_DAYS)`, skips paid/penalized years, derives capacity from the latest filing, posts the 10%-capped penalty, adds the notice, docks regulator reputation, and stamps the penalty key in `programsState.applications` (`:628-709`). Construction review above 1,000 AU is flagged after 90 days and penalized once at 25,000¢ (`:710-777`).
- **Persisted state / invariants.** `ManureManagementPlanState.filings`, `lastAnnualFeePaidYearIndex`; `programsState.applications` markers `mmp_penalized:<year>`, `construction_review*`, `construction_review_checked:<year>`; full validation at `state/manure-invariants.ts:128-320`.
- **Observation / alert.** `NOTICE-MMP-LATE-<year>` and construction-review notices are published in `buildObservation` and mapped to `file_report` by `noticeEnablingTool` (`observe-alerts.ts:4551-4581`); `manureAlerts` emits `manure:mmp_overdue` with `enablingTool: 'file_report'` (`manure-storage.ts:1225-1244`); `get_nmp_status.requirements` lists due/overdue MMP updates with an enabling tool.
- **Ledger / NAV.** Fees and penalties post balanced `fines`/`professional_fees` vs `cash` entries; the paid initial fee is later (defect MMP-H2) carried as a liability in NAV `obligations` via `scoring-nav-helpers.ts#complianceLiabilityNavValueCents:64-73`.

## Deadline inventory (source-verified)

| Obligation | Authority | Value | Consequence / enabling tool |
|---|---|---|---|
| Initial MMP filing | `MMP_INITIAL_FILING_FEE_CENTS` (`manure-management.ts:19`) | 25,000¢ | Required when `mmpRequired`; `file_report(report_type=mmp_initial)` |
| Annual fee | `MMP_ANNUAL_FEE_CENTS_PER_AU`, min/cap (`:21-25`) | 15¢/AU, 1,500–50,000¢ | Due at filing anniversary (`mmpCadenceWindow:98-142`); `mmp_annual_update` |
| Late annual update | `MMP_LATE_PENALTY_PCT`, cap (`compliance.ts:568-571`) | 10%, cap 45,000¢, 30-day grace | One-shot `fines` debit + notice; `file_report` |
| Construction permit/review | `CONSTRUCTION_REVIEW_AU_THRESHOLD` (`compliance.ts:574`) | 1,000 AU; 25,000¢ fee/penalty | `file_report(report_type=construction_review)` |
| P-Index / soil test / samples | `MMP_CALIBRATED_FRAMEWORK` (`manure-management.ts:63-76`) | 4 years; 1 sample/10 ac | `mmpCadenceStatus:152-180` / status read |
| Record retention | `MMP_RECORD_RETENTION_YEARS` (`:28`) | 5 years | Filing stamp + invariant (`manure-invariants.ts:220-222`) |
| Waste collection | `WASTE_COLLECTION_INTERVAL_DAYS` (`waste-system.ts:39`) | 7 days | `COLLECTION_MISSED` notice → `collect_waste` (`:515-539`) |
| Notice to comply | `NOTICE_TO_COMPLY_DAYS` / daily fine (`:45,54`) | 14 days; 500¢/day | `NOTICE_FINE` → `file_report` (`:627-677`) |
| Dead stock | `deadStockDeadlineHours` (`:379`) | 24–72 h | inspection duty → `get_waste_status` (`:682-755`) |
| Synthetic-N threshold | `syntheticNmpThresholdEnforcementStatus` (`manure-management.ts:445`) | `'disabled'` | Intentionally unenforced |

## Findings on this stage

- **MMP-M1 (Medium):** fee collection and filing are local simulation records only (`manure-management.ts:304-306`); see [MMP-M1](findings-and-fixes.md#mmp-m1-medium-filing-and-fee-collection-are-provisional-local-simulation-only).
- **MMP-M2 (Medium):** `WASTE_DUTY_REGULATIONS.manure_storage` and `DUTY_COST_CENTS.manure_storage = 8_000` are published, but `advanceWasteNightTick` only pushes `spill_cleanup`/`dead_stock` into `missedDuties`, and no `chargeWasteDuty(..., 'manure_storage', ...)` caller exists (grep confirms four callers, none for this duty). See [MMP-M2](findings-and-fixes.md#mmp-m2-medium-published-manure_storage-waste-duty-is-never-charged).
