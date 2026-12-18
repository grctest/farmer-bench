# Stage 6 — Live path versus advisory (`mmp`)

**Verdict: Fully functional (with honest, disclosed limits).** `manureManagementStatus` returns the live `mmp_required | safo_exempt` classification with initial-filing and annual-update status; `mmpCadenceStatus` is a live authority called from it. The status explicitly marks fee collection and filing as provisional simulation-only, so no helper is presented as an implemented external loop. The only open item here is the product-level compliance gap MMP-M1 (already recorded, not hidden), not a dead helper.

**Evidence frame:** seed `1`, `standard`, default opening, 365-day horizon (recorded). All current statements **source-verified**.

## Evidence matrix

| Gate | Claim / source symbol | Evidence class |
|---|---|---|
| Exposed | `get_mmp_status` (`tools/registry/compliance.ts:774-798`) returns `manureManagementStatus(state, catalog.animals)`; `get_waste_status` (`tools/registry/operations.ts:70-124`) | source-verified |
| Reachable | `get_mmp_status` phase `'*'`, provider-visible; requires the animal catalog for a status read (`tools/registry/compliance.ts:783-791`), returning a `VALIDATION_ERROR` rather than a silent default if absent | source-verified |
| Executed | `manureManagementStatus` (`manure-management.ts:204-325`) computes design AU, storage AU (`manureStorageAnimalUnits:45-56`), live herd AU, `effectiveAnimalUnits = max(...)`, cadence (`mmpCadenceWindow`), fee arrears, and the return object (`:271-324`) | source-verified |
| Effective | `classification`, `initialFilingStatus`, `annualUpdateStatus`, `annualFeeDueYearIndices`, `constructionPermitReviewRequired`, `mmpCadenceStatus` are all derived from persisted state; `mmpCadenceStatus` has a live caller at `:269` (prompt's "new authority" note) | source-verified |
| Observable | `feeCollection: 'implemented_provisional_simulation_only'`, `filingWorkflow: 'simulation_recorded_unverified'`, `externalSubmission: 'not_performed'` (`:304-306`); `syntheticNThresholdEnforcement: 'disabled'` (`:317`); `facilityWarnings` for stale housing refs (`:227-237`) | source-verified |
| Settled | The read path writes no ledger/state; settlement is in `file_report` (`tools/registry/compliance.ts:209-216`) and `sweepMmpDeadlines` (`compliance.ts:663-687`) | source-verified |
| Durable | Status is recomputed each call from state; `file_report` persists the filing that flips `initialFilingStatus`/`annualUpdateStatus` (`tools/registry/compliance.ts:217-261`) | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `get_mmp_status` is a read-only generated tool (identity/filter/paging keys only, no required args). `get_waste_status` is read-only, phase `'*'`, rejects a caller `day` and discloses the persisted-collection authority (`tools/registry/operations.ts:80-115`).
- **Registration / availability predicate.** Single tool entries; no placeholder/shadow registration; `providerVisibleTools` confirms agent visibility (`tools/registry.ts:962-969`).
- **Handler.** `get_mmp_status` invokes `manureManagementStatus` directly; no caller-controlled threshold or fee is accepted (the read tool takes no such args).
- **Engine mutation.** None on the live path; the status read is pure. The filing authority is `file_report(report_type='mmp'|'mmp_initial'|'mmp_annual_update')` → `fileManureManagementPlan` (`tools/registry/compliance.ts:65-277`), which posts the fee and persists a filing.
- **Scheduler / Night.** `sweepMmpDeadlines` is the Night consequence of an unfiled annual update, wired at `finance/lending-night.ts:126`; `advanceManureStorageNight` is wired at `finance-system.ts:186`.
- **Persisted state / invariants.** `ManureManagementPlanState` and `ManureFacilityInstanceState` (`state/manure-state.ts:82-110`); validated by `assertManureManagementPlanState` (`state/manure-invariants.ts:128-320`).
- **Observation / alert.** `mmpCadenceView` drives both `manureAlerts` (`manure-storage.ts:1225-1244`) and `buildObservation.manureReadiness.mmp` (`observe.ts:3864-3873`); `complianceRequirements` publishes `mmp:annual_update` rows (`compliance.ts:992-1010`).
- **Ledger / NAV.** Read path settles nothing; the paid fee is counted once in cash at filing and (defect MMP-H2) again as a NAV liability.

## Advisory helpers honestly identified

| Helper | Status | Evidence |
|---|---|---|
| `mmpCadenceStatus` | **Live** — called by `manureManagementStatus` (`manure-management.ts:269`) and surfaced as `annualUpdateCadence` (`:302`) | source-verified |
| `mmpCadenceWindow` | **Live** — called by status, filing handler, `sweepMmpDeadlines`, `mmpCadenceView`, `complianceRequirements` | source-verified |
| `mmpPIndexUpdateDue` / `mmpSoilTestDue` / `mmpSoilSamplesRequired` / `mmpAnniversaryMonthDue` | **Live** — called by `mmpCadenceStatus:162-178` | source-verified |
| `mmpConstructionPermitFeeCents` | **Live** — called by status (`:312`) and filing handler (`tools/registry/compliance.ts:134`) | source-verified |
| `syntheticNmpThresholdEnforcementStatus` | **Live status**, deliberately disabled (`:317`, `:445-448`) | source-verified |
| `pollutionLiabilityCents` | **Live** — called by `wasteNightLiabilityAccrualCents:342` and `wasteInspectionOutcome:1106`; uses the persisted rider from `pollutionRiderFor` (`waste-system.ts:555-561`), so a rider activated through `activate_pollution_rider` is honoured. The older prose that the inspection path "supplies no rider" (`lat.md/environmental-systems.md:31`) is stale relative to current source | source-verified |

## Caveat (MMP-M1, recorded here, not a dead helper)

The three disclosure fields are accurate and the filing is real state, but no external submission or verification exists. The prompt's "Live path versus advisory" gate is satisfied because the helper is not misrepresented: `get_mmp_status` is a quote/read, `file_report` is the recorded write, and both say so. See [MMP-M1](findings-and-fixes.md#mmp-m1-medium-filing-and-fee-collection-are-provisional-local-simulation-only).
