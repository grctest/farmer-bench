# Stage: phase clock and tick order

Docs: `lat.md/simulation.md#Phase clock`, `#Tick ordering`, `#Determinism`,
`lat.md/runner-scripts.md`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `end_phase`, `end_day`, `reflect` registered (`tools/registry/clock.ts:15,113,128`) |
| Reachable | Yes | available in interactive phases |
| Executed | Yes | `runDispatcherNoopYears` invokes `end_phase`/`end_day` (`dispatcher-scripted.ts:88-98`) |
| Effective | Yes | `runTick` advances the clock first then runs systems (`tick.ts:102-108`) |
| Observable | Yes | `snapshot` returns stateHash/nav |
| Settled/durable | Partial | no-op CLI writes no archive (see F-10-01) |
| Repeatable/economical | Yes | deterministic seed-addressed RNG |

## Per-stage trace

- **Tool/schema:** `end_phase`, `end_day`, `reflect`
  (`tools/registry/clock.ts`).
- **Handler:** dispatcher `invokeTool`; `endPhase` in `facade.ts:301`.
- **Engine mutation:** `advancePhase(state.clock)` inside `runTick`
  (`tick.ts:104`); four phases per day, 1,460 ticks per crop year
  (`lat.md/simulation.md#Absolute day and horizons`).
- **Scheduler/Night caller:** the canonical order in
  `CANONICAL_SYSTEM_ORDER` (`tick.ts:33-50`) runs every tick.
- **Persisted state/invariants:** `assertStateInvariants` on the Night-close
  cadence (`facade.ts:333-338`), `runTick` validates when requested
  (`tick.ts:116-119`).
- **Observation/alert:** `buildObservation`.
- **Ledger/NAV:** n/a at this stage.
- **Source symbol:** `src/farmbench/engine/tick.ts#runTick`,
  `src/farmbench/engine/facade.ts#endPhase`.
- **Evidence class:** source-verified.

## Notes

- `runTick` rejects a divergent system set via `assertSameSystemSet`
  (`tick.ts:94-96`, `:127-140`), so no-op and provider runs share the same
  physics.
- The no-op loop advances exactly `years * 1460` ticks unless bankruptcy
  breaks it (`dispatcher-scripted.ts:45,88-98`).
- The loop calls only `end_phase`/`end_day`; `reflect` is never invoked by
  the control (F-10-02).
