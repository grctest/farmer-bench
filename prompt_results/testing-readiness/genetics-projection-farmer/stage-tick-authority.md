# Stage: tick is the only head-count authority

Traces the canonical mutation path and the invariant boundary.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | Night livestock system in the tick set. | source-verified |
| Reachable | Yes | `runTick` iterates registered systems (`tick.ts:87-120`). | source-verified |
| Executed | Yes | `updateLivestock` calls `advanceHerdForTick` (`livestock.ts:556`; `livestock-tick.ts:729`). | source-verified |
| Effective | Yes | Settles integer head loss and mortality debt (`livestock-tick-helpers.ts#settleMortality`). | source-verified |
| Observable / recoverable | Yes | `get_herd_status` publishes herd state. | source-verified |
| Settled / durable | Yes | `assertStateInvariants` runs after every tick (`tick.ts:116-118`). | source-verified |
| Repeatable / economical | Yes | Deterministic seeded draws. | source-verified |

## Trace

- **runTick:** `runTick` advances the clock, runs each system, then validates invariants (`tick.ts:87-120`).
- **advanceHerdForTick:** canonical livestock mutation (`livestock-tick.ts:729`), including dam/neonatal loss, density mortality and disease effects (`livestock-systems.md` Aggregate tick exposure).
- **Timed reproduction authority:** `advanceHerdGestation` and `advanceReproductionNight` are the recorded reproduction paths (`livestock.md` Detail levels).
- **Invariants:** `assertStateInvariants` validates herd state after the tick (`tick.ts:116-118`; `invariants.ts#assertSoils` etc.). Projection outputs never enter state, so there is nothing for the invariant to reject.

## Result

Only the canonical livestock systems change head counts; projections are not wired into the tick. **Stage fully functional.**
