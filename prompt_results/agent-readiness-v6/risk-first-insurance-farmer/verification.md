# Verification — Risk-first / insurance-and-survival farmer (re-run)

**Re-run metadata:** 2026-11-28, current source `b170effb` (21:23 UTC). Re-verified after `d65e9624`, `b22a8a34`, `54238115`, `9fe6429a`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/information-programs.md`, `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/runner-scripts.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/compliance-trade.md`, `lat.md/environmental-systems.md`, `lat.md/error-model.md`, `lat.md/tool-catalog.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries:295-297,371,641`; `disaster-aid.ts#disasterAidToolEntries`; `programs.ts#programsToolEntries`; `emergency-response.ts#emergencyResponseToolEntries`; `finance.ts#financeToolEntries`.
- `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` / `#indemnityCents` / `#reportCropLossNotice` / `#cropClaimReadiness` / `#insuranceAppealDecision` / `#settleDuePreventedPlanting`; `non-crop-insurance.ts#encodeNonCropPolicy` / `#decodeNonCropPolicy` / `#claimNoticeMet` / `#claimPayoutCents` / `#resolveNonCropLoss`.
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` / `#openIncident:282` / `#respondToIncident:358` / `#advanceIncidentsNight:451-506` / `#incidentAlerts:508-545`; caller `engine/labor-system.ts:689`.
- `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`; `programs.ts#evaluateExtendedProgram` / `#acreageReportKey`.
- `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` / `#insuranceSettlementNight`; `obligations-night.ts#upcomingObligationItems:57` / `#leaseRentNight`; `finance-system.ts#createFinanceSystem`.
- `src/farmbench/engine/fsa.ts#liquidationPriority` / `#debtDischarge`; `scoring.ts#bankruptcyReason` / `#terminalSettlementPayout`; `runner/dispatcher.ts#invokeTool`.
- `src/farmbench/engine/observe.ts#buildObservation`; `observe-alerts.ts#noticeEnablingTool`; `tools/tool-codes.ts#TOOL_RESULT_CODES`; `state/invariants.ts#assertStateInvariants`.

## Method

Traced registry → schemas → availability → validation → dispatcher → handler → engine mutation → Night settlement → observation → ledger/NAV → invariants by direct reads and symbol searches. Checked state-derived evidence, typed result codes, non-destructive retries, duplicate ids, bankruptcy guards and incident accrual.

## Evidence classes used

- **source-verified** for current traces and finding status.
- **committed-artifact** for `lat.md/` docs and root docs.
- **historical** for prior-audit leads.
- **runtime-probed**: none (no dispatcher probe, test, check chain, script or live provider).

## Re-status of prior findings

- **F16-02 — STILL OPEN:** `advanceIncidentsNight:464,491` gates on `status === 'open'` and escalates after one charge.
- **F16-01 — FIXED (re-verified):** claim documents state-derived from `claimDocumentsFiledForCrop`; caller flag echoed in `ignoredArgs`.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and solvency **not runtime-probed**.
- No tests/check chain/live provider (per prompt guardrails).

## Caveat

Source snapshot at `b170effb`. Other agents may edit source in parallel. A source-only audit cannot assert dispatcher success or persona survival/profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`; changed files `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/finance/insurance-night.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/tools/registry/insurance.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
