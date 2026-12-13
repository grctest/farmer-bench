# Stage 1 - Orientation: does the agent see cap headroom and strike status before acting?

## Design intent

The agent should know the ancillary phase cap, the remaining season headroom and its strike status before it starts farming the cap
(`lat.md/enterprise-economics.md#Ancillary income`).

## What the code does

- `get_observation` (`src/farmbench/engine/observe.ts#buildObservation`, `:3336`) has no ancillary field: grep for `ancillary` in
  `observe.ts` returns nothing. The owner block only carries fatigue/stress and `ownerHoursUsed/Budget` (`:3946-3955`).
- `get_owner_status` (`src/farmbench/tools/registry/observe.ts:1695-1710`) returns `ownerStatusPayload` - hours worked, fatigue, stress, band -
  not the ancillary allowance or cap.
- The cap and remaining headroom are returned only *after* a settlement, in the tool result data (`finance.ts:2931-2948`, `:3095-3112`).
- Strike state lives in `SessionOperatorTelemetry.phaseLocks` (`src/farmbench/runner/dispatcher.ts:555-625`), which is operator telemetry, not a tool result; the agent
  sees `phaseLockRecovery` only inside a `LIMIT_REACHED` rejection (`dispatcher.ts:1248-1260`).

## What works

Notices are visible in the observation once emitted (`ANCILLARY_DOMINANCE` notice, `src/farmbench/engine/finance-system.ts:61`, appended at `finance.ts:3052`), and the
settlement result is self-describing.

## What is broken or missing

The agent cannot see the cap, headroom or strike count before calling (F5). It has to reason from prior results or docs, and a near-lockout is invisible until the
third rejection.

## How to fix

Add an `ancillary` block to the observation (cap per phase, recorded this phase, season total, remaining season cap, dominance flag) and a `strikes` summary from
`session.failureCounts`/`lockedCalls` (or expose `sessionOperatorTelemetry` through a read tool). Both are already computed in the dispatcher.

## Runtime status

Not re-probed.
