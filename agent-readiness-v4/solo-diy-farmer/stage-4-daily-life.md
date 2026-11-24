# Stage 4 — Daily life (v4)

## Intended behavior

`lat.md/community-welfare.md` and `prompts/04-solo-diy-farmer.md` §3.4 require fatigue, `SUSTAINABLE_DAILY_HOURS`, rest days, `heroScheduleDetected`, `slipRate`, injury with `blockedCapabilities`, and `ownerStatusPayload`, with a fallback so an injured solo owner is not dead-ended.

## Current state

**Works (source-verified, runtime not re-probed).** The dispatcher's `OWNER_CAPABILITY_BLOCKED` branch returns owner-only alternatives and `expectedRecoveryDay` when `crewHired === 0` (`src/farmbench/runner/dispatcher.ts:1040-1063`); `rest_until_fit` is registered (`src/farmbench/tools/registry/labor.ts:445-453`) and implemented in the dispatcher; `ownerRecoveryGuidance` returns the same list (`src/farmbench/engine/wellbeing-system.ts`). Hazardous field/livestock success records exposure through a single choke (`ownerExposureForTool` + `resolveOwnerExposure` in `dispatcher.ts`, S2 fixed). `ownerCapacityMultiplier` reaches scheduler progress and phase capacity (`src/farmbench/engine/scheduler/capacity.ts`, S3 fixed). `get_action_capacity` reports owner hours via `ownerHoursForState` (NEW-2 fixed).

**Broken/missing — NEW-1 (Low, still-open).** The alternatives at `dispatcher.ts:1050-1056` are static and still include `rest_until_fit` for a blocked convalescent, while that tool's `available:` predicate still requires `isOwnerUnavailable(...)` (`src/farmbench/tools/registry/labor.ts:449-453`); `blockedCapabilities` persist into convalescence (`src/farmbench/engine/labor-system.ts`). The advertised escape can therefore be unavailable.

## Fix

Derive alternatives from tools actually available to the session (`crewHired === 0 && !isOwnerUnavailable && recoveryDaysRemaining > 0` → `['get_owner_status','end_day']`), or widen `rest_until_fit`'s predicate to `isOwnerUnavailable(...) || recoveryDaysRemaining > 0`.

## Verdict

The injury dead end is fixed; one advertised-but-unavailable escape remains.
