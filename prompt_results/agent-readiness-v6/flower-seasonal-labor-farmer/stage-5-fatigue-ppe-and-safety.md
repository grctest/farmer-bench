# Stage 5 — Fatigue, PPE, safety (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Rest, PPE, and safety incidents change cut capacity/cost through state-derived factors.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| rest / fatigue | `rest_worker`, `safety.ts#evaluateWorkSafety`, `safetyHazardRate` | source-verified | supported |
| PPE stock / hazard | `labour-compliance.ts#ppeStatus`, `ppeHazardFactor`, `buy_ppe`, `complete_safety_inspection` | source-verified | supported |
| compliance night | `advanceLabourComplianceNight` | source-verified | supported |
| owner exposure | `owner-exposure.ts#ownerExposureHazard`, `requiredOwnerCapability` | source-verified | supported |
| cut-level effect | `workerSkillFactor` divides per-cut labour (`crop-completion.ts:1370`); fatigue lowers skill factor | source-verified | supported |

**Trace:** fatigue/PPE state → safety evaluation → skill/hazard factor → cut value and per-cut labour charge → ledger/observation. Incidents and missing PPE are actionable alerts, not silent misses.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion` (Flower cut labour line), `setStandingDuty`, `handHarvestLabourRequirementForCrop`, `workerSkillFactor`. Historical stage analysis above is retained.
