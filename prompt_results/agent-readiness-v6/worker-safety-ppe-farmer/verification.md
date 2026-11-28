# Verification — worker-safety and PPE farmer

**Re-run metadata:** 2026-11-28; current source commit `b22a8a34`. The previous v6 deliverables were committed at `265dcc16`. All 10 deliverable files in this folder were replaced in this re-run. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/environmental-systems.md`
- `lat.md/compliance-trade.md`
- `lat.md/machinery-labor.md`
- `lat.md/community-welfare.md`
- `lat.md/finance-night.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/tool-domains.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/invariants.md`
- `lat.md/scoring.md`
- `lat.md/weather.md`
- `README.md`
- `CHANGELOG.md`
- `docs/reference/scripted-year-baseline.json` (lens-id check)

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
- `#availableToolsForState`
- `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/observe.ts#observeToolEntries`
- `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`
- `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`
- `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`
- `src/farmbench/engine/workforce.ts#attemptCertification`
- `src/farmbench/engine/safety.ts#evaluateWorkSafety`
- `#isSafetyCertified`
- `#SAFETY_INCIDENT_COST_CENTS`
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `src/farmbench/engine/task-assignments.ts#cdlGateForHaul`
- `src/farmbench/engine/labor-system.ts#rollInjury`
- `#advanceOwnerWellbeingTick:386`
- `src/farmbench/engine/labour-compliance.ts#buyPPE`
- `#ppeHazardFactor`
- `#fileLabourFiling`
- `#advanceLabourComplianceNight`
- `src/farmbench/engine/safety-system.ts#safetyIncidentRate`
- `#heatInjuryFactor`
- `#ergonomicInjuryRate`
- `src/farmbench/engine/wellbeing-system.ts#ownerInjuryProbability`
- `#advanceOwnerWellbeing:73`
- `src/farmbench/engine/owner-exposure.ts#ownerExposureHazard`
- `src/farmbench/tools/registry/operations.ts`
- `src/farmbench/tools/registry/storage.ts:549`
- `src/farmbench/engine/bin-entry.ts#performBinEntry:160`
- `#recordBinEntry`
- `#assertBinEntryState`
- `src/farmbench/engine/labour-management.ts#workersCompPremiumCents`
- `#workersCompClaimCents`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/profit-opportunities.ts`

## Method

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) → `providerVisibleTools` (:736) / `exportToolSchemas` (:802) → `availableToolsForState` (:714) → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Direct source reads only.
Each prior finding's exact symbol was re-opened; helper callers were searched directly to distinguish live seams from advisory-only helpers. The 2026-11-28 commits `d65e9624` and `b22a8a34` were diffed to attribute recent fixes; none of the open findings below was resolved by those two commits.

## Evidence classes used

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Re-status of prior findings

- WSP-5 — STILL OPEN (source-verified + committed-artifact). No safety lane in `V6_PERSONA_LENSES` after the 2026-11-28 commits.
- WSP-7 — STILL OPEN (source-verified). Direct search of `profit-opportunities.ts` shows certification only as a generic sale credential, not a safety lever.
- WSP-8 — RESOLVED (re-verified). Owner tick wrapper now exists with live callers.
- WSP-2/4/6 — CLOSED (re-verified). Safety inspection tools, injury-roll inputs and status disclosure are live.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider was run.
- Generic `marketLens`/`herdLens` counterfactuals price a field, not this persona's decision; they cannot establish persona viability.

## Caveat

Source snapshot only. Other agents may edit source in parallel. A source-only audit can establish a defect or an impossibility but cannot assert that a dispatcher path succeeds or that the persona is profitable on a fixed seed.
