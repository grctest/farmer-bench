# Stage 4 — Daily life loop

**Question:** Do owner fatigue, sustainable hours, rest days, hero-schedule slip/injury risk, `blockedCapabilities` and the no-hire recovery path work with critical-alert wake and horizon clamping?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `advanceOwnerWellbeing`, `ownerInjuryProbability`, `isOwnerUnavailable`, `ownerStatusPayload`, `OWNER_RECOVERY_DAYS` exported | `src/farmbench/engine/wellbeing-system.ts` (line 71 for advance; constants at lines 12,15) | source-verified | Pass |
| Owner capability map owned by `owner-exposure` | `src/farmbench/engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS` line 137; `#appendOwnerExposure` / `#consumeOwnerExposure` | source-verified | Pass |
| Wellbeing advanced on Night/labor tick | `engine/labor-system.ts:424,760,1254` call `advanceOwnerWellbeingTick` | source-verified | Pass |
| `rest_until_fit` is dispatcher-owned with horizon clamp | `runner/dispatcher.ts`; `tool-catalog.md:47` | source-verified | Pass |
| Capability blocks are enforced in dispatcher guard chain | `lat.md/tools.md#Dispatcher sessions` | source-verified | Pass |

## Trace

- **Public tools:** `get_owner_status`, `rest_until_fit`, `end_day`/`reflect`, `get_observation` (critical alerts).
- **Handler:** dispatcher evaluates owner injury through `owner-exposure` before handler invocation; `rest_until_fit` advances days until recovery, clamped to the horizon.
- **Engine mutation:** wellbeing hours/fatigue/recovery counters, owner-exposure log, injury state.
- **Night caller:** `advanceOwnerWellbeingTick` in `createLaborSystem`.
- **Observation:** `blockedCapabilities` and owner status; critical alerts can wake the owner before the requested rest end.
- **Ledger/NAV:** injury downtime costs output, not direct cash; owner labor cost is zero.

## What works

Fatigue and injury are real operational constraints with a live Night caller and a dispatcher-level capability block. The no-hire recovery path exists (`rest_until_fit`) and is horizon-clamped, so a solo agent can recover without hiring.

## What is broken or missing

The capability map is a static constant (`OWNER_CAPABILITY_TOOLS`); if a new hazardous tool is registered without an entry, its owner exposure is unattributed. Critical-alert wake can shorten a requested rest, but the wake condition is not published in `get_owner_status`, so an agent cannot predict recovery length. No runtime probe verified that an injured owner can resume an owner-operated order without hiring.

## Fix

Add a registry-name integrity check for `OWNER_CAPABILITY_TOOLS` at registry install time (mirroring `engine/enabling-tool-integrity.ts#validateRegisteredToolReference`), and publish `expectedRecoveryDays` plus `criticalWakeConditions` in `get_owner_status`.

## Regression scenarios

- **Positive:** after an injury, a hazardous tool is blocked with a specific code; `rest_until_fit` recovers the owner and the tool is reachable again.
- **Negative:** `rest_until_fit` with a wake horizon beyond day 365 is clamped and reports the actual recovery day.
