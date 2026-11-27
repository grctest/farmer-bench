# Death is terminal

**Verdict: PARTIAL (operationally terminal, outcome vocabulary silent).** Death freezes the run and transfers no land, but there is no named `FarmOutcome` for it.

## Design intent

[[lat.md/community-welfare.md#Succession]]: "Retirement and illness are active, non-terminal owner states while death ends the run without inheritance; the removed ownership-transfer tool leaves only a documenting stub." [[lat.md/simulation.md#Farm state and invariants]] requires terminal-state invariants after death.

## Source trace (source-verified)

- `src/farmbench/engine/owner-lifecycle.ts:134` comment: "Owner death ends the run; there is no family inheritance of the farm." `:135-152` `recordOwnerDeath` validates day 1..365 and non-negative year, then returns a lifecycle with `status:'deceased'`, `landlordMode:false`, `deathDay`, `deathYearIndex` — no parcel, ledger or cash fields.
- `src/farmbench/engine/owner-lifecycle.ts:171-175` `isRunOverByOwnerDeath` is the single predicate.
- `src/farmbench/engine/facade.ts:310-315` `endPhase` returns the run unchanged when bankrupt **or** `isRunOverByOwnerDeath(ownerLifecycleOf(run.state))`, so no further `runTick` runs.
- `src/farmbench/tools/registry/operations.ts:792-833` the `settle_owner_lifecycle` mutation writes `ownerLifecycle`, emits `OWNER_DECEASED`, and returns `data.runOver = isRunOverByOwnerDeath(lifecycle)`; preconditions block calls on a terminal lifecycle (`:780-782`).
- `src/farmbench/engine/scoring.ts:119-124` `FarmOutcome` is exactly `completed | bankrupt | agent_failure | provider_failure | interrupted` — no owner-death variant.

## Observed state changes / rejection codes (source-derived)

- No inheritance: `recordOwnerDeath` only changes lifecycle fields; no `buy_land`/parcel transfer helper is called, matching the removed-transfer stub at `succession.ts:114-116`.
- Run freezes after death because `endPhase` short-circuits; a subsequent owner-lifecycle tool call is refused with `PRECONDITION_FAILED` (`operations.ts:780-782`).
- Score effect: the frozen state is scored on the normal two-basis path (`scoreFarmRun`, `scoring.ts:968`); an operator reading a sealed card sees `completed` rather than a named death outcome. This is a reporting/terminal-attribution gap, not a land windfall.

## Assessment

The strategic objective — "death ends the run with no inheritance" — holds. The residual finding is that terminal attribution does not name death in `FarmOutcome`, so a leaderboard/report cannot distinguish a completed season from a death-terminated one without reading notices. Medium.
