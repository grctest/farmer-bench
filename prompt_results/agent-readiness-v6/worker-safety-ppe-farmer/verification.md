# Verification — worker-safety and PPE farmer (current-source re-run, 2026-11-29)

Current source commit `b170effb` (HEAD); prior deliverables at `b22a8a34`. All 10 files in this folder were replaced. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/machinery-labor.md`, `lat.md/community-welfare.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `lat.md/validity.md`, `README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#availableToolsForState/#exportToolSchemas`; `tools/input-schema-fallbacks.ts`; `runner/tool-validation.ts#validateToolArgs`; `runner/dispatcher.ts#invokeTool`; `tools/registry/observe.ts#observeToolEntries`; `tools/registry/compliance.ts#complianceToolEntries`; `engine/observe.ts#buildObservation`; `tools/registry/labor-training.ts`, `tools/registry/workforce.ts#workforceToolEntries`; `engine/workforce.ts#attemptCertification`; `engine/safety.ts#evaluateWorkSafety`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `engine/task-assignments.ts#cdlGateForHaul`; `engine/labor-system.ts#rollInjury`; `engine/labour-compliance.ts#buyPPE/#ppeHazardFactor`; `engine/safety-system.ts#safetyIncidentRate/#heatInjuryFactor/#ergonomicInjuryRate`; `engine/wellbeing-system.ts#ownerInjuryProbability`; `engine/owner-exposure.ts#ownerExposureHazard`; `engine/labor-system.ts#advanceOwnerWellbeing`; `tools/registry/operations.ts`, `tools/registry/storage.ts`, `engine/bin-entry.ts#performBinEntry/#recordBinEntry`; `engine/labour-compliance.ts#fileLabourFiling/#advanceLabourComplianceNight`; `engine/labour-management.ts#workersCompPremiumCents/#workersCompClaimCents`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; `validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES`; `runner/lifecycle-drivers-environmental.ts:1746`; `runner/scenario-library.ts#runV6PersonaCounterfactuals`.

## Method

`TOOL_REGISTRY` → provider/schema export → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine mutation → Night roll → observation → ledger/NAV → invariants. Direct reads only; each prior finding's exact symbol re-opened at `b170effb`.

## Evidence classes used

**source-verified**, **committed-artifact**, **historical** only. No **runtime-probed** evidence (no dispatcher probe, `bun test`, check chain, script, CLI or live provider).

## Re-status of prior findings

- WSP-5 — **RESOLVED**: `v6-worker-safety-ppe-farmer` lane now exists (`persona-lanes.ts:77`) and is runnable; it is a `proxy:true` 90-day synthetic-lot lane, not an incident-priced lane.
- WSP-7 — **STILL OPEN** (`profit-opportunities.ts` has no safety case).
- WSP-8, WSP-2/4/6, bin-entry parity — **RESOLVED/CLOSED** (re-verified).

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, incidents and persona profitability not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider run.
- The proxy persona lane prices a synthetic lot, not certified/PPE crew outcomes; it cannot establish zero-harm profitability.

## Caveat

Source snapshot only at `b170effb`; parallel edits possible. Source-only audit can establish defects, not dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS`; changed files `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/tools/registry/operations.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
