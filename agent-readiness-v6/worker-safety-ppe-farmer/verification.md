# Verification — worker-safety and PPE farmer

## Documents and source read

- Prompt: `prompts/46-worker-safety-ppe-farmer.md` (full).
- Design docs: non-test `lat.md/` inventory and `lat.md/agent-readiness.md`; root `README.md` and `CHANGELOG.md` consulted.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/observe.ts` (`observeToolEntries` :1152-1185, `hazards` :1162), `src/farmbench/tools/registry/compliance.ts` (`complianceToolEntries`), `src/farmbench/tools/registry/labor-training.ts`, `workforce.ts`, `labor.ts`, `labor-payroll.ts`, `operations.ts`, `storage.ts` (enter_bin :382), `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/workforce.ts` (`attemptCertification`), `src/farmbench/engine/safety.ts` (`evaluateWorkSafety`, `scheduleSafetyInspection` :225, `completeSafetyInspection` :260), `src/farmbench/engine/task-assignments.ts` (`cdlGateForHaul`), `src/farmbench/engine/labor-system.ts` (`rollInjury` :102-135, heat :714, `runNightDomainPasses`), `src/farmbench/engine/labour-compliance.ts` (`buyPPE`, `ppeHazardFactor`, `fileLabourFiling`, `advanceLabourComplianceNight`), `src/farmbench/engine/safety-system.ts` (`safetyIncidentRate`, `heatInjuryFactor`, `ergonomicInjuryRate`), `src/farmbench/engine/wellbeing-system.ts`, `src/farmbench/engine/owner-exposure.ts`, `src/farmbench/engine/bin-entry.ts` (`performBinEntry`, `recordBinEntry`, `assertBinEntryState`), `src/farmbench/engine/drying.ts` (`binEntryAllowed`), `src/farmbench/engine/labour-management.ts` (`workersCompPremiumCents`, `workersCompClaimCents`), `src/farmbench/engine/observe-alerts.ts` (:539), `src/farmbench/engine/profit-opportunities.ts` (no safety case), `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`.

## Evidence classes used

- **source-verified** for registry, handler, Night roll, bin-entry choke, thin status envelope and unwired inspection helpers.
- **committed-artifact** for published profitability flags.
- **historical** for prior v4 material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, dispatcher probes, or live providers were executed. No seed/ruleset/opening scenario was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check before treating WSP-2/4/6/7 as open.
- Injury-rate arithmetic, rotation exposure deltas and persona economics are unresolved without a runtime probe.
