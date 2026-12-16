# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Deadlines are part of `Observation` (`deadlines: readonly DeadlineObservation[]`, observe.ts:3433) built every phase by `buildObservation` (observe-views.ts:5093-5129).
- `get_observation` is registered in every phase (`src/farmbench/tools/registry/observe.ts`), and `get_upcoming_obligations` exposes the longer payable wall on demand
  (`src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, tool in the finance group).
- `get_insurance_status`, `get_lease_status` and program tools are the read/action counterparts for the named families.

## What is broken or missing

- The deadline row is the only place the long-horizon named dates appear; there is no dedicated `get_deadlines` tool with paging or filtering by kind, so a busy slice must be eyeballed.

## Fix

- Add a paged read-only deadline tool (or a `kind` filter on `get_observation`) so the agent can isolate lease/RMA/contract dates.
