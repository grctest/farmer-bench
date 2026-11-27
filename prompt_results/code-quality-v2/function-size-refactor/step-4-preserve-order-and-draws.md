# Step 4 — Preserve order and draws

`lat.md/design-decisions.md#Determinism first`, `#Hash order`, `#Comparability contracts` and `#Immutable state` are the binding constraints on every extraction. Source-verified draw sites inside the violating functions:

| Function | Draw site | Stream / address |
|---|---|---|
| `engine/crop-completion.ts#applyHarvestCompletion` | :2448 | `uniform(seed ?? 'farmbench', 'stones.damage', completedClock.day, rngPhaseCoordinate(...))` |
| `engine/bees.ts#createApiarySystem` | :958, :1027, :1394 | three `uniform(seed, 'apiary', completedClock.day, rngPhaseCoordinate(...))` calls: queen check, spray drift, winter loss |
| `engine/livestock-tick.ts#advanceHerdForTick` | :833 | `uniform(seed, 'livestock', context.completedClock.day, rngPhaseCoordinate(...))` |

## Invariants to preserve byte-for-byte

1. **RNG address:** keep seed fallback, stream name, day, phase coordinate and entity id at each call. A draw is a pure function of `(seed, stream, day, phase, index)` (`core/rng.ts#uniform`); hoisting a draw out of a loop or across a branch changes every later draw's meaning even though the function itself is stateless.
2. **Ledger/posting order:** `applyHarvestCompletion` posts three entries at :2462, :2494, :2515; `lat.md/finance.md` and `#Hash order` make posting order hash-relevant.
3. **Conditional spreads:** `...(field.deepCompaction === undefined ? … : {…})` at :1745 and `...(field.compaction === undefined ? … : {…})` at :2318 — key presence is a provider/tool contract, not a style choice.
4. **System order:** `engine/tick.ts#CANONICAL_SYSTEM_ORDER` (:26) and `assertSameSystemSet` (:113) reject missing/extra slots; extracting helpers inside a system must not change which system runs when.
5. **Night order:** `engine/finance-system.ts#createFinanceSystem` owns hash order for settlements; no finance extraction is proposed here.
6. **Sorting:** any extracted reporting helper uses `core/canonical.ts#compareCodeUnits`, never `localeCompare` (`design-decisions#Hash order`).

## Verification requirement

After implementation, `bun run golden` and `bun run reference:check` must pass unchanged, with a fixed seed (`--seed 1`). Neither command could be run in this audit (`bun` missing); this is a requirement for the future pass, not a result claimed here.
