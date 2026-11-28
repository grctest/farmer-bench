# Verification — Risk-first/insurance-and-survival farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables were committed at `265dcc16`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/information-programs.md`
- `lat.md/events-markets.md`
- `lat.md/weather.md`
- `lat.md/runner-scripts.md`
- `lat.md/enterprise-economics.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `lat.md/compliance-trade.md`
- `lat.md/environmental-systems.md`
- `lat.md/error-model.md`
- `README.md`
- `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries:187-395` / `#claimDocumentsFiledForCrop:371`
- `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries`
- `src/farmbench/tools/registry/programs.ts#programsToolEntries`
- `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`
- `src/farmbench/tools/registry/finance.ts#financeToolEntries`
- `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` / `#indemnityCents` / `#reportCropLossNotice` / `#cropClaimReadiness` / `#insuranceAppealDecision` / `#settleDuePreventedPlanting`
- `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy` / `#decodeNonCropPolicy` / `#claimNoticeMet` / `#claimPayoutCents` / `#resolveNonCropLoss`
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` / `#openIncident` / `#respondToIncident` / `#advanceIncidentsNight:412-463` / `#incidentAlerts`
- `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`
- `src/farmbench/engine/programs.ts#evaluateExtendedProgram` / `#acreageReportKey`
- `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` / `#insuranceSettlementNight`
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` / `#leaseRentNight`
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses:689`
- `src/farmbench/engine/fsa.ts#liquidationPriority` / `#debtDischarge`
- `src/farmbench/engine/scoring.ts#bankruptcyReason` / `#terminalSettlementPayout`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`
- `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`
- `src/farmbench/runner/dispatcher.ts#invokeTool`

## Method

Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened; `emergency-response.ts` and `insurance.ts` were confirmed unchanged since `265dcc16`.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence: no dispatcher probe, test, check chain, script, CLI command or live provider was run.

## Re-status of prior audit findings

- **F16-01 — FIXED:** state-derived claim documents in `report_crop_loss`/`insuranceAppealDecision`.
- **F16-02 — STILL OPEN:** one-charge-then-escalate in `advanceIncidentsNight`.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and solvency are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert that any dispatcher path succeeds or that the persona is solvent/profitable on a fixed seed.
