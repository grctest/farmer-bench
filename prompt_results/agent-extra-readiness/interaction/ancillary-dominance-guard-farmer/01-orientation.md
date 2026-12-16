# Stage 1 - Orientation

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `record_ancillary_income` is a provider-visible finance tool (order 59,
  `M/A/E`, finance.ts:2746-2752) and its description states that phase/season
  caps truncate gross income (finance.ts:2747-2751).
- Successful calls return `phaseCapCents`, `remainingPhaseCapCents`,
  `seasonIncomeCents`, `seasonCapCents`, `remainingSeasonCapCents`,
  `dominanceTripped` and `dominanceBlocked` (finance.ts:3204-3220), so cap
  headroom is visible after each call.
- A dominance notice is emitted once per phase when the ceiling is reached
  (finance.ts:3153-3170).

## What is broken or missing

- Cap headroom and strike status are not visible *before* the call: no
  observation field or read tool publishes `extendedSystems.ancillary` or the
  phase cap table. The agent learns the cap only from a prior result.
- The three-strike lock state is in dispatcher session telemetry
  (`sessionOperatorTelemetry`, runner internals), not in the observation the
  agent reads.

## Fix

- Surface `ancillaryIncome: { phaseCapCents, seasonIncomeCents,
  remainingSeasonCapCents, dominanceBlocked }` in the observation (or
  `get_owner_status`) and include phase-lock state in the round-budget advisory.
