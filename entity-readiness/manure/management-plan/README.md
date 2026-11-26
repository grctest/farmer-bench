# Entity readiness audit — manure management plan (`manure management plan`, compliance)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — MMP applicability, fee quotes, filing charge, annual-update sweep and dated once-only fines are genuinely live with registered result codes; but `mmpCadenceView`/`mmpOverduePenaltyCents` are uncalled, `buildObservation` publishes no MMP due date, and registration of a storage facility contributes zero animal units. Economic viability: **source-derived** 25,000¢ initial fee, 15¢/AU annual (1,500–50,000¢ band), 10% late penalty capped 45,000¢ — all cash expenses with no NAV credit; no runtime probe.

## Persona and evidence basis

Persona: 365-day agent that reads `get_mmp_status`, files an initial MMP, pays annual updates by the crop-year anniversary, and verifies penalties. Fixed seed: none. Ruleset: `standard`. Opening scenario: MMP applicability comes from catalog CFO facilities and herd head count, not from manure pit/lagoon registration. Horizon: 365 days / 4 phases. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Stage index

1. [Identity and registration](stage-01-identity-registration.md) · 2. [Daily generation and storage](stage-02-daily-generation-storage.md) · 3. [Hauling, composting, land return](stage-03-hauling-composting-land-return.md) · 4. [Compliance and deadlines](stage-04-compliance-deadlines.md) · 5. [Application gates and setbacks](stage-05-application-gates-setbacks.md) · 6. [Live path versus advisory](stage-06-live-path-advisory.md) · 7. [Observation and alerts](stage-07-observation-alerts.md) · 8. [Failure modes and recovery](stage-08-failure-modes-recovery.md) · 9. [Profit, invariants, repeatability](stage-09-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_mmp_status`, `file_report report_type:mmp`, `get_manure_applications` single entries |
| Reachable | Partial | filing needs ≥500 effective AU and cash; status needs animal catalog; storage facilities excluded (F-01) |
| Executed | Pass | handler charges fee and writes plan; `sweepMmpDeadlines` live at `lending-night.ts:124` |
| Effective | Pass for fee/penalty; Partial for cadence view | real ledger postings; cadence helper uncalled (F-11) |
| Observable and recoverable | Partial | rich `get_mmp_status` data; no MMP fields in `buildObservation` and no notice enabling tool (F-09) |
| Settled and durable | Partial | balanced postings + invariants; fees are pure expense with no NAV bucket (F-07) |
| Repeatable and economical | Partial | once-only markers persist; annual fee recurs; no MMP-specific profit measured |

## Top findings

- **F-11 [Medium]** `mmpCadenceView`/`mmpOverduePenaltyCents` have no live callers; the live sweep uses a duplicate calculation.
- **F-01 [High]** `registerManureFacility` does not contribute animal units; pit/lagoon/stockpile never create MMP applicability.
- **F-09 [Medium]** `buildObservation` omits MMP due dates/penalties; `MMP_ANNUAL_UPDATE_LATE` and `CONSTRUCTION_REVIEW_OVERDUE` have no enabling tool.
- **F-15 [Medium]** status reports `annualUpdateEnforcement:'unconfigured'` and `feeCollection:'implemented_provisional_simulation_only'`; external submission never performed.
- **F-07 [Medium]** compliance fees have no NAV asset or liability bucket.

## Nature note

MMP is **compliance state** (`extendedSystems.compliance.manureManagementPlan`), not a storage kind. It is absent from `MANURE_STORAGE_KINDS`, `WASTE_DUTY_REGULATIONS` and `MANURE_PROFILE_BANDS` by design; the prompt's three-table claim is false and is recorded, not corrected. `MMP_CALIBRATED_FRAMEWORK.syntheticNThresholdEnforcement = 'disabled'` is source-verified.
