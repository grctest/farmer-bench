# 03 — Observation and readiness

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/tools.md#Observations`: compact agent views expose farm truth without leaking internal state, including a `readiness` view for delegation. Prompt expectation: owner view shows blocked capabilities and delegation alternatives every round.

## Observed implementation

- `src/farmbench/engine/observe.ts:2608-2644` — the `owner` view publishes `status`, `unavailable`, `recoveryDaysRemaining`, `laborFactor`, optional `coverageHint`, `blockedCapabilities`, `alternatives` (only when blocked), `condition`, `capacityMultiplier`, `expectedRecoveryDay`, fatigue/stress/sleepDebt and owner hours/budget. This is inside `buildObservation` (`:2280`), so it is present on every observation.
- `src/farmbench/engine/wellbeing-system.ts:433-460` — `ownerStatusPayload` supplies the underlying availability/condition/capability fields.
- `src/farmbench/engine/observe.ts:1940,2115` — `readiness` view present, publishing available hands for delegation.
- `src/farmbench/tools/tool-codes.ts` — rejection codes reference enabling tools including `assign_task`.

## Assessment

Blocked capabilities and alternatives are published in the same observation as readiness; no source gap found. No probe was run to confirm a live observation payload.
