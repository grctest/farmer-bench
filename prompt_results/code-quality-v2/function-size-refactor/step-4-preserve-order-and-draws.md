# Step 4 — Preserve order and draws

This step records the ordering/immutability obligations that any step-3 extraction must freeze. All line numbers and quotes were verified against current source. `lat.md/design-decisions.md#Determinism first`, `#Immutable state`, `#Hash order`, `#Comparability contracts`, and `lat.md/simulation.md#Tick ordering` are the design anchors.

## 4.1 RNG draw sites inside oversized functions

Source-verified `uniform(` calls inside the large bodies:

| File | Line | Stream | Coordinate | Address shape |
|---|---:|---|---|---|
| `src/farmbench/engine/livestock-tick.ts` | `:625-636` | `'livestock'` | `'health'`, `herd.id` | `uniform(seed, 'livestock', completedClock.day, rngPhaseCoordinate(yearIndex, phase, 'health', herd.id), 0)` |
| `src/farmbench/engine/bees.ts` | `:814-825` | `'apiary'` | `'queen_failure'`, `entry.colony.id` | queen checkpoint gate; day 1/120/240, morning |
| `src/farmbench/engine/bees.ts` | `:883-894` | `'apiary'` | `'spray_drift'`, `entry.colony.id` | spray-drift exposure; uses `driftProbability` from siting geometry |
| `src/farmbench/engine/bees.ts` | `:1220-1231` | `'apiary'` | `'winter_loss'`, `entry.colony.id` | winter survivor filter inside `apiary.filter(...)` |

**Constraint:** `src/farmbench/core/rng.ts#uniform` draws by seed, stream, day, phase and index. Moving any of these calls relative to another draw reassigns its index, changing mastitis/SCC, queen failure, drift health loss, or winter survivors and breaking golden no-op hashes. The prior audit flagged only the livestock draw; the three apiary draws are a **newly surfaced gap** (finding F-03).

**Required behavior for extraction:** pass an explicit immutable draw-address object (`seed`, stream, `completedClock.day`, `yearIndex`, `phase`, coordinate, id, index) into the helper; keep each call at the same point in the per-herd / per-colony loop; never hoist draws, never introduce helper-local streams, never replace `rngPhaseCoordinate` with a shortcut. The `apiary.filter` at `:1210-1233` must remain a filter (its `removedColonyIds` set at `:1234-1238` depends on identity), not a `for` loop with reordered draws.

## 4.2 Canonical serialization and key order

- `lat.md/design-decisions.md#Hash order`: anything reaching a hash has fixed order; `src/farmbench/engine/observe.ts#buildObservation` sorts by code units via `src/farmbench/core/canonical.ts#compareCodeUnits`, not locale order. Extracted observation helpers must not introduce `Array.prototype.sort()` without pinning `compareCodeUnits`.
- `src/farmbench/engine/state/types.ts#FarmState` omits absent extended keys canonically. Conditional spreads such as `storage.ts:1015` (`...(cropId.length > 0 ? {grainHandlingProfile} : {})`), `:1016-1024` (`wetHoldingWindow`), and `observe-views.ts:933` / `:937` (`compoundFactor`, `campaignId`) must be copied verbatim; materializing an absent key as `undefined`/`null` changes prompt fingerprints and hashes.
- `lat.md/design-decisions.md#Immutable state`: `src/farmbench/engine/facade.ts#snapshot` caches by state identity and state spreads into new objects. Helpers must return new state objects; the accumulation pattern in `advanceHerdForTick` (`let fields`, `inventory`, `ledger`, `detailGenetics` at `:516-519`) must keep merge order.

## 4.3 Tick system order and the agronomy grid tail

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#validateSystemOrder` (`tick.ts:130-149`, 20 lines), and `#assertSameSystemSet` (`tick.ts:113-127`, 15 lines) fix and verify system order (`lat.md/simulation.md#Tick ordering`).
- `src/farmbench/engine/agronomy.ts:1299-1309` carries the explicit comment: the §B grid tick "runs here, at the tail of the Agronomy slot: after the scheduler system, before the livestock system (24 §2.2 steps 3→4→5)"; it is "no-op by reference for `standard`". The actual call `applyGridTickToState(withInventory, seed, context.completedClock, …)` at `:1305-1309` must remain the **last statement** of `createApiarySystem`-style `run` for agronomy (`:1310`), after `postBurstPipeRepairs` and the inventory spread. It must not be called from a per-field helper.
- Night subsystem order is documented in `lat.md/design-decisions.md#Hash order` as hash order; `createFinanceSystem` is cited there. No finance helper extraction is proposed in this pass.

## 4.4 Dispatcher guard order

`invokeToolCore` (`dispatcher.ts:881-1528`) guard order is observable: round-budget exhaust (`:890-903`) → JSON-serializability (`:905-920`) → `MAX_ARGS_BYTES` (`:921-934`) → unknown tool with `failureCounts.set(failureKey, current + 1)` and `LIMIT_REACHED` at `current >= 2` (`:936-964`) → **external-labor disable (`:967-979`, new since prior audit)** → `dry_run` rejection (`:980-…`). Each guard writes `session.idempotency.set(callId, result)` when `callId !== undefined` before returning. Centralizing the tail must not reorder these checks or drop `rejectionRead`/`chargeRound` flags passed to `rejectedToolEnvelope`.

`lat.md/simulation.md#Phase clock` states `invokeToolCore` enforces the phase boundary: night rejects mutations with `PHASE_NOT_ALLOWED` while read-only reads, `dry_run` previews (on cloned state), and phase-advance tools remain callable.

## 4.5 Scripted driver order

`runScriptedFarmYears` (`runner/scripted.ts:167-939`) must keep: `createRun` `:184` → optional `transformState` `:198-201` → `createSession` `:202` → `invoke` binding `:210-213` → `prelude` `:214-216` → year loop `:255` → day loop `:292` → all tool calls in original sequence → folds and `scoreFarmRun` `:907` → `stateHash` `:908` → result `:909-933` → non-enumerable `finalState` `:934-937`. Any helper extraction that changes the order of tool calls changes the state hash and the published reference-year artifact.

## 4.6 Verification expectation

Per `lat.md/testing.md#Golden runs`, golden no-op hashes pin whole-run identity and `bun run reference:check` re-verifies the 365-day reference. After any implementation, run fixed-seed probes (`--seed 1`) and compare terminal hashes/mastitis/SCC/queen/winter outcomes before and after. In this environment those commands are blocked by `EIO` (step 6); no behavior claim is made beyond "no source was changed".
