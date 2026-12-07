# Stage: colony identity and high-water mark

Path: reuse a high-numbered colony id after winter loss; split below health
threshold. Design authority: `lat.md/state-model.md#Core and extensions`,
`lat.md/livestock.md#Apiary#Shared apiary gates`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `manage_bees action=establish` and `action=split`. |
| Reachable | yes | `allocateColonyId` at `src/farmbench/engine/apiary-gates.ts:48-59`. |
| Executed | yes (source) | Establish `registry-livestock-bees.ts:300`, persist at `:343-346`; split `registry-livestock-bees-actions.ts:1097`, persist at `:1194-1202`. |
| Effective | yes | Id = `max(live B-n ids, persisted apiaryColonyHighWater) + 1`, so a lost highest colony is not reused. |
| Observable/recoverable | yes | Allocation and high-water returned in tool data. |
| Settled/durable | yes | `withColonyHighWater` writes `extendedSystems.apiaryColonyHighWater` (`:62-73`). |
| Repeatable/economical | yes | Monotonic across establish/split. |

## Per-stage trace

- Engine: `#allocateColonyId`, `#withColonyHighWater`.
- Callers: `manageBeesEstablish` and `manageBeesSplit`.
- Winter loss: removing a colony does not lower `apiaryColonyHighWater`, so the
  next allocation continues above it.
- `deriveSplitReady` (`src/farmbench/engine/bees.ts:336-344`) is state-derived
  (queenright, population, withdrawal, syrup) but has **no caller** and omits
  the `SPLIT_MIN_HEALTH_PCT` check, so it can disagree with `splitGate` (F3).
  The observation uses `splitGate`, not this helper.
- Source symbol: `src/farmbench/engine/apiary-gates.ts#allocateColonyId`,
  `#withColonyHighWater`; `src/farmbench/engine/bees.ts#deriveSplitReady`.
- Evidence class: source-verified.

## Assessment

High-water identity is fully functional. `deriveSplitReady` is dead and
inconsistent (F3).
