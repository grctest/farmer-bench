# High-water mark — hive-multiplier farmer

## Verdict

**Guarded.** Colony ids are monotonic from both live ids and a persisted high-water mark, which survives winter loss.

## Design intent (lat.md)

- `lat.md/livestock.md#Shared apiary gates` (`:43`) says `[[src/farmbench/engine/apiary-gates.ts#allocateColonyId]]` allocates from live `B-<n>` ids and the persisted `apiaryColonyHighWater` mark and `[[...#withColonyHighWater]]` stores it; "the mark prevents reuse of a high-numbered id after winter loss".
- `lat.md/state-model.md#Core and extensions` (`:9-13`) explains that optional seams such as this live on `ExtendedSystemsState` and are persisted canonically.

## Source verification (source-verified + runtime-probed)

- `src/farmbench/engine/apiary-gates.ts:7-12` — module augmentation declares `ExtendedSystemsState.apiaryColonyHighWater`.
- `src/farmbench/engine/apiary-gates.ts:41-52` — `allocateColonyId` computes `max(live B-<n> sequences, persisted mark ?? 0) + 1`, returns `{id: 'B-'+padStart(3,'0'), highWater}`.
- `src/farmbench/engine/apiary-gates.ts:55-66` — `withColonyHighWater` writes the mark into `extendedSystems`.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:985-995,1082-1085` — the split handler allocates an id, refuses if that id is already present, and persists `highWater` in the returned state; `:1087-1096` publishes `apiaryColonyHighWater` in `data`.
- `src/farmbench/tools/livestock/registry-livestock-bees.ts:184` — the `establish` path also uses the allocator (catalog `max_colonies` gating).
- `src/farmbench/engine/state/invariants-livestock.ts:407-419` — the hub rejects a persisted mark behind any live id.
- `src/farmbench/engine/state/invariants.ts:1103-1105` — `assertUniqueIds` rejects duplicate apiary colony ids.

## Observed state changes / rejection codes / score effects

- **Runtime-probed (pure helper, synthetic state, no model provider):** live `B-005` plus persisted mark `7` → `allocateColonyId` returned `{id:'B-008', highWater:8}` — the allocator advanced past both sources; `withColonyHighWater(...,9)` returned a state with mark `9`. This directly refutes "reuse the highest previously seen id after loss".
- **Source-verified:** winter loss removes entries from `state.apiary` but does not lower `extendedSystems.apiaryColonyHighWater`, so the next establish/split still allocates a fresh higher id. A caller-supplied colony id is not read by either handler.
- **Rejection codes:** `VALIDATION_ERROR` if the allocated id is already in use (`:986-994`), `CAPACITY_EXCEEDED` at catalog `max_colonies`, `TypeError` from the invariant hub if the persisted mark falls behind live ids.
- **Score effect:** a phantom reused id would corrupt pollination/honey attribution; with the mark and duplicate-id invariant, no such credit can attach.

## Gap

No functional gap. The mark is only written by the two allocation handlers; a hypothetical third writer that creates a colony without calling `withColonyHighWater` would be caught by the invariant only if its id exceeded the mark (it would not, since the allocator reads the mark). Keeping all creation on the allocator is the single-writer contract.

## Fix direction (prose only)

None required. Optional: expose `apiaryColonyHighWater` in `get_apiary_quality`/`get_observation` so an agent can see the persisted ceiling rather than inferring it from live ids.
