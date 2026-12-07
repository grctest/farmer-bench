# Stage 5: Phase commit

Does each boundary settle its work exactly once as the clock crosses it?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `end_phase` tool |
| Reachable | Yes | Dispatch path, any phase |
| Executed | Yes | `advanceSessionPhase` → `endPhase` → `runTick` |
| Effective | Yes | One `advancePhase` per `runTick` |
| Observable | Yes | New clock in envelope/observation |
| Settled | Yes | `commitSessionPhase` persists each phase |
| Repeatable | Yes | Deterministic system set |

## Trace

- Tool: `end_phase` (`src/farmbench/tools/registry/clock.ts:15-108`) validates args but returns
  the state unchanged; the dispatcher performs the advance.
- Dispatcher: for an `OK` `end_phase` with no sleep it calls
  `advanceInteractivePhase` (`src/farmbench/runner/dispatcher.ts:1576`).
- Engine mutation: `advanceInteractivePhase` (`src/farmbench/runner/phase-advance.ts:229-271`)
  calls `advanceSessionPhase` once for morning/afternoon/night, and twice when the completed
  phase is evening (`evening→night`, then `night→morning`) at lines 238-252. Each call enters
  `endPhase` (`src/farmbench/engine/facade.ts:301`) → `runTick`
  (`src/farmbench/engine/tick.ts:87`) which advances the clock exactly once
  (`tick.ts:102-105`).
- Persistence: `advanceSessionPhase` commits through `commitSessionPhase`
  (`phase-advance.ts:162-174`).
- Source symbol: `advanceInteractivePhase` (`phase-advance.ts:229`), `runTick` (`tick.ts:87`).
- Evidence class: source-verified.

## Verdict

Functional. The evening→morning crossing commits two ticks (night included), so no boundary is
skipped or double-counted; each `runTick` advances exactly one tick. No finding.
