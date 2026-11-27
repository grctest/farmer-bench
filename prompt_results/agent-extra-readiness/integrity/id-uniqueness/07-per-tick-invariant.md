# Stage 7 — Per-tick invariant

## Question

Does `assertStateInvariants` at each validated tick surface duplicate-id failures to the agent?

## Intended contract

`lat.md/invariants.md#Invariant hub:9-16`: duplicate ids fail fast.

## Evidence

- **Source-verified:** `assertStateInvariants:109 → assertUniqueIds:1078-1158 → assertUnique:1222-1225`, throwing `TypeError`. Hub call sites: `tick.ts:103`, `effects.ts:115`, `scheduler/index.ts:1268`, `facade.ts:185/245/307`, `snapshot-storage.ts:344`, `cli/verify-run.ts:28`.
- **Source-verified gap / runtime-probed:** `runner/dispatcher.ts#invokeToolCore:1508,1560` commits tool state without the hub. In `out-hub.json`, an invalid state survived `createSession`, a read tool and a mutating `soil_test`, then threw at `end_phase`. So a duplicate id minted by a tool can be committed and observed before the next tick rejects it.

## Verdict

**Hub catches duplicates at ticks; the tool commit is a blind window.** Finding F2 in [findings-and-fixes.md](findings-and-fixes.md).
