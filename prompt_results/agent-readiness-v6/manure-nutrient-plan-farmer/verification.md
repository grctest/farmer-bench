# Verification — manure and nutrient-plan farmer (current-source re-run, 2026-11-29)

Current source commit `b170effb` (HEAD); prior deliverables at `b22a8a34`. All 10 files in this folder were replaced. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/livestock-systems.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry/compliance.ts#complianceToolEntries:241,484,537-540`; `tools/registry/manure-storage.ts#manureStorageToolEntries:13,111`; `tools/registry/manure.ts#manureToolEntries`; `tools/registry/soil-amendments.ts#soilAmendmentToolEntries`; `tools/registry/observe.ts#observeToolEntries`; `engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD:12`, `#manureStorageAnimalUnits:43-54`, `#animalUnitCapacity:139-141`, `#manureManagementStatus:150,151,190-215`, `#manureManagementAnnualFeeCents`, `#MMP_INITIAL_FILING_FEE_CENTS`, `#MMP_ANNUAL_FEE_MIN_CENTS`, `#MMP_ANNUAL_FEE_CAP_CENTS`, `#mmpConstructionPermitFeeCents`, `#mmpSoilSamplesRequired:332`, `#mmpAnniversaryMonthDue:340`, `#mmpPIndexUpdateDue:298`, `#mmpSoilTestDue:315`, `#syntheticNmpThresholdEnforcementStatus:355`; `engine/manure-application.ts#calculateManureNutrients/#MANURE_PROFILE_BANDS/#validateManureProfile/#validateManureApplicationRecordUnits/#manureSetbackCheck/#MANURE_SETBACK_M/#manureVolatilizationLossFraction/#manureWinterSpreadAssessment/#isWithinProvisionalWinterManureBan/#manureIncorporationTiming`; `engine/manure-storage.ts#registerManureFacility/#dailyManureKg/#advanceManureStorageNight:501-619/#haulManure/#buildCompostPile/#turnCompost/#applyFinishedCompost/#manureAlerts:1086/#mmpCadenceView:1139`; `engine/compliance.ts#sweepMmpDeadlines:557/#MMP_LATE_PENALTY_PCT/#MMP_LATE_PENALTY_CAP_CENTS/#recordConstructionReview/#CONSTRUCTION_REVIEW_AU_THRESHOLD`; `engine/finance/lending-night.ts#settlementSweepsNight:124`; `engine/finance-system.ts#createFinanceSystem`; `engine/soil-amendments.ts#applySoilAmendment`; `engine/observe.ts#buildObservation:2622`; `engine/observe-alerts.ts#noticeEnablingTool/#namedDeadlines`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#computeNav`; `engine/state/invariants-extra.ts#assertManureStorageState`; `engine/state/invariants.ts#assertStateInvariants`; `validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES:41-112`; `runner/lifecycle-drivers-environmental.ts:740-746`.

## Method

`TOOL_REGISTRY` → provider/schema export → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine mutation → Night storage + settlement sweeps → observation → ledger/NAV → invariants. Direct reads only; each prior finding's exact symbol re-opened at `b170effb`.

## Evidence classes used

**source-verified**, **committed-artifact**, **historical** only. No **runtime-probed** evidence (no dispatcher probe, `bun test`, check chain, script, CLI or live provider).

## Re-status of prior findings

- MF-01 — **STILL OPEN** (`manure-management.ts:201,214`; `compliance.ts:557`; `lending-night.ts:124`).
- MF-03 — **STILL OPEN** (`tools/registry/compliance.ts:537-540`).
- MF-02 — **STILL OPEN** (`manure-management.ts:298-357`, no external callers).
- MF-05 — **STILL OPEN** (`manure-management.ts:151` vs `:205`).
- MF-04 — **RESOLVED** (episode marker at `manure-storage.ts:514,523-531,550-555,619`).
- MF-06/07 — **RESOLVED** (re-verified).

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, overflow penalties, filing penalties and persona profitability not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider run.
- No dedicated MMP/manure persona lane exists; the published soil N/P/K lens does not price MMP compliance or nutrient return.

## Caveat

Source snapshot only at `b170effb`; parallel edits possible. Source-only audit can establish defects, not dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/manure-management.ts#MmpCadenceStatus`; changed files `src/farmbench/engine/manure-management.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/tools/registry/manure.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
