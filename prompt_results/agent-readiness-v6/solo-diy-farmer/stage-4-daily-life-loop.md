# Daily life loop — solo DIY farmer

**Verdict: Fully functional for technical owner constraints — capability integrity now enforced (SOLO-03 resolved).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `blockedCapabilities`, `ownerStatusPayload`, `rest_until_fit`, `get_owner_status` | live | source-verified |
| Fatigue/injury | `advanceOwnerWellbeing:73`, `ownerInjuryProbability`, `isOwnerUnavailable:420` | live | source-verified |
| Recovery | `ownerStatusPayload:434`, `ownerRecoveryGuidance:495` | days/condition/cause/capacity disclosed | source-verified |
| Capability map | `OWNER_CAPABILITY_TOOLS:138`, `assertCapabilityToolsRegistered:149` | stale names fail closed (SOLO-03 resolved) | source-verified |
| No-hire recovery | `rest_until_fit`, no-hire alternatives | live | source-verified |

## Trace

Owner injury, fatigue and blocked capabilities are live operational constraints with disclosed recovery paths and no-hire alternatives. The capability map now fails closed on stale tool names (SOLO-03 resolved).

## How to fix

No fix needed for the resolved item; keep the integrity assertion in the attribution choke.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Now fully functional — SOLO-03 closed by the current symbols listed below. Current relevant symbols: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
