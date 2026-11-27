# Verification — worker-safety and PPE farmer

## What was run

No application execution: no `bun test`, no check chain, no CLI command, no dispatcher probe, no live provider. **Runtime behavior is not re-probed.** All findings are **source-verified**; generic reference statements are **committed-artifact**/**historical**.

## Source-verified checks

| Check | Result | Citation |
|---|---|---|
| Registry uniqueness / visibility / schemas | Pass | `src/farmbench/tools/registry.ts:578,635,714,736,802` |
| Dispatcher validation, alias normalization, idempotency | Pass | `dispatcher.ts:832,1416-1438`; `tool-validation.ts:39`; `registry-types.ts:325` |
| All section-3 status/action tool names registered | Pass | `tools/registry/{observe,compliance,labor,labor-training,workforce,operations,storage,infrastructure}.ts` |
| Certification allowlist + seeded exam + caps | Pass | `src/farmbench/engine/workforce.ts:957+` |
| Safety inspection tools registered | Pass (WSP-2 closed) | `src/farmbench/tools/registry/labor.ts:2083,2161` |
| PPE stock/cost/hazard authority | Pass | `src/farmbench/engine/labour-compliance.ts:441,168` |
| PPE + cert reach injury rolls | Pass (WSP-4 closed) | `src/farmbench/engine/labor-system.ts:190-220`; `safety-system.ts:24` |
| Safety status exposes PPE/heat/strain | Pass (WSP-6 closed) | `src/farmbench/tools/registry/observe.ts:1359-1387` |
| Bin-entry dual-path parity | Pass | `tools/registry/{operations,storage}.ts`; `engine/bin-entry.ts:160,270,361` |
| Owner wellbeing tick symbol | Fail (stale citation) | `wellbeing-system.ts:71` (`advanceOwnerWellbeing`); prompt's `advanceOwnerWellbeingTick` absent |
| Safety opportunity / counterfactual | Fail | `profit-opportunities.ts`; `lifecycle-drivers-environmental.ts:1589` |

## Symbol status

All other section-4 named symbols were found in current source: `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `TOOL_ARG_KEYS_BY_NAME`, `fallbackArgKeysFor`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `observeToolEntries`, `complianceToolEntries`, `laborTrainingToolEntries`, `workforceToolEntries`, `attemptCertification`, `evaluateWorkSafety`, `activateOperationWorkOrder`, `cdlGateForHaul`, `rollInjury`, `buyPPE`, `ppeHazardFactor`, `safetyIncidentRate`, `heatInjuryFactor`, `ergonomicInjuryRate`, `ownerInjuryProbability`, `ownerExposureHazard`, `performBinEntry`, `recordBinEntry`, `assertBinEntryState`, `fileLabourFiling`, `advanceLabourComplianceNight`, `workersCompPremiumCents`, `workersCompClaimCents`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. Only `advanceOwnerWellbeingTick` is stale (WSP-8).

## Limitations

- Source-only analysis can establish missing discovery lanes and stale citations; it cannot prove a full-season injury outcome.
- Filesystem reads intermittently returned `Input/output error`; every cited line was re-read until a clean read. No claim rests on a failed read.
