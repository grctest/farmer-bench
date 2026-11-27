# Step 4 — Order stability

Checks `CANONICAL_SYSTEM_ORDER` / `assertSameSystemSet`, Night finance order, evidence sorting and canonical serialization, plus parallel parity.

## Tick set and order

- `src/farmbench/engine/tick.ts:26-43` fixes the 16-slot `CANONICAL_SYSTEM_ORDER` (`clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation`). `clock` is advanced directly; `scoring`/`observation` are reporting passes with no tick factory (`tick.ts:19-24`).
- `runTick` (`tick.ts:80-106`) advances the clock, runs systems in the supplied order, then asserts invariants. It calls `assertSameSystemSet` when `expected` is supplied (`tick.ts:87-89`) and always calls `validateSystemOrder` (`tick.ts:90`).
- `assertSameSystemSet` (`tick.ts:113-127`) rejects missing/extra names. `validateSystemOrder` (`tick.ts:130-149`) rejects unknown/duplicate/out-of-order systems via `SYSTEM_INDEX` (`tick.ts:61-63`).
- `src/farmbench/engine/systems.ts#standardSystemNames` (`systems.ts:136-154`) and `createStandardSystems` (`systems.ts:157-212`) keep the expected set and the built set in lockstep, including the always-present `aquaculture` slot (`systems.ts:146`, `:187`).
- The facade supplies `expected` for the default path (`src/farmbench/engine/facade.ts:284-286`), so the set guard is active for real runs. Callers passing explicit systems get order validation only, as documented (`facade.ts:243-247`).

**Verified:** the previous audit's "two canonical standard identities" finding is fixed: `explicitConfig` now excludes `rulesetId === 'standard'` (`facade.ts:103-112`), and a regression test asserts parity (`tests/unit/p0-canonical-persistence.test.ts:73-81`). The narrower `difficulty: 'standard'` case remains (L-2).

## Night finance order

`src/farmbench/engine/finance-system.ts:86-146` sequences the Night subsystems explicitly and documents that this is ledger-posting/hash order (`finance-system.ts:3-8`, `:73-85`). The order is fixed, including the documented day-365 reorder that moves `taxAuditNight` after `patronageNight` (`finance-system.ts:108-126`), followed by compliance, interest, sweeps, covenants, consultation, manure storage, market rhythm and strip-trial settlement (`finance-system.ts:127-143`). All draws use `ctx.seed` from `systemSeed(context)` (`finance-system.ts:99`).

## Locale-free sorting

- Canonical JSON sorts object keys, `Map` entries and `Set` values with `compareStrings → compareCodeUnits` (`src/farmbench/core/canonical.ts:106-127`, `:146-168`, `:179-181`), normalizes `-0` to `0` and rejects non-finite/unsafe-int numbers (`canonical.ts:76-85`).
- `compareCodeUnits` is used throughout observation/evidence and domain ordering, e.g. `src/farmbench/engine/observe-views.ts:690`, `:783`, `:815`, `:1536`, `:1567`, `:1612`, `:1994`, `:2034`; `src/farmbench/engine/observe-alerts.ts:294`, `:1514`; `src/farmbench/engine/finance.ts:544`; `src/farmbench/engine/community.ts:345`, `:397`, `:538`; `src/farmbench/engine/elevator.ts:542-547`; `src/farmbench/engine/livestock-processing.ts:355-359`; `src/farmbench/tools/registry-work-order-zones.ts:295`, `:301`. `buildObservation`'s doc explicitly requires code-unit ordering (`src/farmbench/engine/observe.ts:1167-1178`). No `localeCompare` call exists in `src/`.

## Parallel parity (gap)

- Shard planning keys are deterministic and lexicographically sortable: grid keys `${fieldId}:${chunkId.padStart(6)}` (`src/farmbench/engine/spatial/parallel/shards.ts:48-76`, `:67`) and herd keys `${herdId}:${start.padStart(8)}` (`shards.ts:79-106`, `:98`). `sortByKey` / `mergeScalarPartials` fold in sorted-key order (`shards.ts:108-131`). The threaded runner and persistent pool both feed `recombineNightClose` (`scripts/bench/parallel-workers.ts:77-82`, `:280-293`).
- **M-2:** `referenceNightClose` accumulates field sums in `rasters` array order (`src/farmbench/engine/spatial/parallel/kernels.ts:60-76`, `:66-68`), while the sharded path sorts partials by key (`src/farmbench/engine/spatial/parallel/pool.ts:89-114`, `:103-110`). If `fieldIds` lexicographic order differs from array order, floating-point addition order differs and the values can differ by ULPs.
- **M-2 (coverage):** the parity test compares through `checksumScalar` (`kernels.ts:94-97`) at 6 decimal places (`tests/unit/parallel-determinism.test.ts:52-65`), and uses fixtures with implicit `fieldIds` `field-0`, `field-1` (`parallel-determinism.test.ts:22-48`, `pool.ts:54-57`), so neither the misordering case nor a true bit-for-bit difference is observable.
- **L-1:** `recombineNightClose` classifies partials by `key.startsWith(`${herdId}:`)` (`pool.ts:103-108`). A grid key whose `fieldId` equals/matches `herdId` would be misclassified as a herd partial, silently changing the result.

## Conclusion

Core ordering contracts are intact; the parallel parity claim is the weakest link and is not proven bit-exact by source or test. Fixes are in `findings-and-fixes.md` (M-2, L-1). No code was changed.
