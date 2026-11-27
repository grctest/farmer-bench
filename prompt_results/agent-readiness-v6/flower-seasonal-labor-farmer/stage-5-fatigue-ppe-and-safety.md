# Stage 5 — Fatigue, PPE and safety (flower seasonal-labor)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `rest_worker`, `buy_ppe`, `complete_safety_inspection`, `evaluateWorkSafety`; trace `safetyHazardRate`, `ppeStatus`, `ppeHazardFactor`, `ownerExposureHazard`; verify fatigue/rest, PPE stock, and safety incidents change capacity or cost during repeat cutting.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor.ts#laborToolEntries:307` (`rest_worker`); `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (`buy_ppe`, `complete_safety_inspection`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `worker_id`/`ppe_type` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Worker/PPE validation. |
| Handler | `src/farmbench/engine/safety.ts#evaluateWorkSafety:70`; `src/farmbench/engine/labour-compliance.ts#ppeStatus:198` | source-verified | Safety gate and PPE read live. |
| Engine mutation | `src/farmbench/engine/safety.ts#safetyHazardRate:19`; `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor:168`, `#advanceLabourComplianceNight:342`; `src/farmbench/engine/owner-exposure.ts#ownerExposureHazard:111`, `#requiredOwnerCapability:163` | source-verified | Hazard/PPE/exposure factors live. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678`; `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight:342` | source-verified | Night compliance pass runs. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` (owner work state) | source-verified | Bounded fatigue/PPE. |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717` | source-verified | PPE/rest alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | PPE/inspection cost posts cash. |

## Positive path

Fatigue, PPE and safety are live: `evaluateWorkSafety:70` gates unsafe work, `safetyHazardRate:19` and `ppeHazardFactor:168` price risk, `ppeStatus:198` reads stock, `advanceLabourComplianceNight:342` applies compliance over time through the shared night pass (`runNightDomainPasses:678`), and `ownerExposureHazard:111` prices owner exposure. PPE/inspection costs post real cash.

## Negative / guard path

These factors cannot change cut capacity or cost because no cut work order consumes them (Stage 3). `safetyHazardRate:19` and `ppeHazardFactor:168` affect generic worker/exposure state, not a stem cut. The persona's claim that safety incidents change capacity during repeat cutting is unsupported.

## Findings

- **FL-04 (Critical):** wire safety/PPE/fatigue factors into the new cut settlement — see [findings-and-fixes.md](findings-and-fixes.md).
