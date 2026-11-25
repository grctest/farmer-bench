# Stage 5 — Targeted intervention (precision agronomy)

**Stage verdict:** Partially functional.

**Scope:** `release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`, pest thresholds/resistance, label checks and normal crop work orders; paid controls changing live damage/yield with non-destructive rejection recovery.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified | Intervention tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | source-verified | spray aliases. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/field-work.ts:127-129` | source-verified | `sprayThresholdBlock`. |
| Engine mutation | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (71), `#beneficialFieldFactor` (132), `src/farmbench/engine/wildlife.ts#installWildlifeControl` (414), `#wildlifeFieldFactor` (291), `src/farmbench/engine/pests.ts#advancePestPressure` (22) | source-verified | Live damage/yield factors. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Pest pressure advances. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Control records bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified | Actionable alerts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Control costs post. |

## Positive path

Beneficial releases and wildlife controls write persisted records that scale damage/pest factors, and `checkApplicationLabel` rejects non-compliant spray work without destroying the proposal.

## Negative / guard path

Efficacy decay and bounded control records are source-verified; no runtime claim is made about whether a rejected treatment's retry path is exercised end-to-end.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
