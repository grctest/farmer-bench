# Step 2 — Return new state

Verify that every state transition rebuilds state with spreads / `map` / `filter`
rather than mutating the input. This document records the transition paths that
were traced and the one deliberate mutable exception; it proposes no edits.

## 2.1 The tick loop

`engine/tick.ts:87-97` is the canonical transition choke point:

```ts
let current: FarmState = { ...state, clock: advancePhase(state.clock) };
for (const system of systems) {
  current = system.run(current, systemContext);
}
if (options.validate ?? true) assertStateInvariants(current);
return current;
```

- The input `state` is never written; the first line allocates a fresh root.
- Each `TickSystem.run` contract is `(state: FarmState, context) => FarmState`
  (`:48-51`), so a system cannot signal a transition by mutating.
- `validateSystemOrder` (`:122-141`) and `assertSameSystemSet` (`:105-119`) inspect
  but never write state.
- `facade.ts#endPhase` (`:232-289`) wraps `runTick` in `{ ...run, state: … }`,
  leaving the previous `FarmRun` untouched.

## 2.2 Effect and ledger commits

`engine/effects.ts#applyEffects` (`:104-115`) folds an effect list by rebinding
`current = applyEffect(current, …)`. `applyEffect` (`:118-201`) returns a fresh
root for every effect:

| Effect | Fresh-state construction | Line |
|---|---|---|
| `post` | `{ ...state, ledger, finance: { ...state.finance, cashCents: … } }` | `:131-138` |
| `create_inventory_lot` | `{ ...state, inventory: [...state.inventory, { ...effect.lot }] }` | `:152` |
| `remove_inventory_lot` | `inventory: state.inventory.filter(…)` | `:158-162` |
| `emit` | `notices: [...state.notices, { … }]` | `:164-177` |
| `schedule` | `scheduled: [...state.scheduled, { … }]` | `:188-199` |
| `set` / `delta` | `applyScalar` → spreads into `finance` or `map`s `machines` / `inventory` / `structures` / `livestock` | `:245-291` |

`engine/ledger.ts#postLedgerEntry` (`:127-…`) uses `ledger.accounts.map(...)` and
a fresh `postings` array rather than appending in place. The design doc calls
effects "auditable … state changes as data" (`lat.md/engine-support.md#Effects and commands`),
which is consistent with the implementation.

## 2.3 Tool handler transitions

`runner/dispatcher.ts#invokeToolCore` (`:881-…`) receives a `ToolResult` carrying a
new `state` from each handler; handlers uniformly return `{ ...state, … }` with
`map`/`filter` for nested collections. Representative path:

- `dispatcher.ts:1367-1388`: `nextState = result.state`; optional owner-exposure
  resolution rebinds `nextState`; the injection-evidence branch uses
  `{ ...nextState, evidence: { injectionFollowed: true } }`; then
  `let nextRun = { ...session.run, state: nextState }`. No write to
  `session.run.state`.
- `dry_run` (`:967`, `:1173`) never commits `result.state`; `tools/dry-run.ts:33-35`
  clones both state and args with `structuredClone` so a preview cannot alias live
  state.
- `endPhase` (`:1383-1400`) rebinds `nextRun` from `advanceSleepDays` instead of
  mutating the existing run.

## 2.4 Domain transitions

Sampled across the engine to confirm the pattern is systemic, not local:

| Module | Transition style | Evidence |
|---|---|---|
| `engine/facade.ts` | `applyRunConfigToState` rebinds `state`; competitors spread into a new root | `:133-153` |
| `engine/restoreRun` | `structuredClone` then `{ ...cloned, fields: cloned.fields.map(...) }` | `:195-209` |
| `engine/livestock.ts` | `let ledger/inventory/fields = state.…`, rebuilt via `map`, returned in a new root | `:354-372, 536-539` |
| `engine/land-enterprises.ts` | `fields: state.fields.map(...)` with `delete` on the copied field | `:246-258, 297-322` |
| `engine/owner-exposure.ts` | `[...previous, next].slice(...)`; `delete` on copied `extendedSystems` | `:63-84` |
| `engine/memory.ts` | spreads for `sections`, `entries`, `sectionEntries`, `archive` | `:541-551, 582-619` |
| `engine/scheduler/zone-commit.ts` | `const fields = [...state.fields]`, slot replaced with `{ ...field, … }` | `:105-…` |

## 2.5 The one deliberate mutable exception

`LivestockHerdTickContext` (`engine/livestock-tick.ts:118-…`) is a per-herd scratch
object, not state. `advanceHerdForTick` (`:487-…`) reads it into locals
(`:511-515`) and writes back four aggregated collections at `:1264-1267`; the
owner `engine/livestock.ts:536-539` copies those into a fresh `FarmState`. This is
a local accumulator pattern (like `let current` in `runTick`) and does not create
a shared mutable reference from any prior state. Similarly `ReflectionTracker`
(`runner/reflection.ts:6-13`) and `ToolSession` (`runner/dispatcher.ts:280-288`)
hold mutable bookkeeping but never state fields.

## 2.6 Conclusion

Every traced path returns a new object or a new array. There is **no rewrite to
apply** in this step. The proposed fixes in
[findings-and-fixes.md](findings-and-fixes.md) are limited to cases where a new
object is built with an illegal `undefined` own key (F-01) and to defense-in-depth
guards that keep future changes inside this discipline (F-02/F-03). Evidence that
the current rewrites preserve hashes: `bun run golden` and `bun run reference:check`
both PASS ([step-6](step-6-validation.md)).
