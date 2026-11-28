# No half-applied mutation

**Docs:** `lat.md/tools.md#Dispatcher sessions`, `lat.md/simulation.md#Farm state and invariants`. **Source:** `runner/dispatcher.ts:915+`, `runner/session-snapshot.ts#restoreSessionMutable`, `engine/state/invariants.ts#assertStateInvariants:106`. Evidence `S`.

## Intended behaviour

A rejected call leaves state and ledger unchanged.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Reject before handler | Dispatcher guard branches precede handler invocation (`dispatcher.ts:915-1150`) `S` | guarded |
| Batch failure | `invokeBatch` restores the session snapshot on failure (`session-snapshot.ts#restoreSessionMutable`) `S` | guarded |
| Post-collision validation | `assertStateInvariants` runs at tick/validation boundaries (`invariants.ts:106`; `facade.ts:303-309`) — **F-3 (Low, evidence note)**: it is a safety net, not a collision participant | note |

## Verdict

**HELD** on atomicity; one Low evidence note F-3.
