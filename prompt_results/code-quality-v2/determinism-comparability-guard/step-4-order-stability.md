# Step 4 — Order stability

Check canonical system order, system-set assertion, night finance order, evidence sorting and canonical serialization.

## Source-verified fixed orders

- `src/farmbench/engine/tick.ts:26-43` — `CANONICAL_SYSTEM_ORDER` fixes 16 slots clock → climate → events → scheduler → agronomy → livestock → apiary → aquaculture → machinery → labor → markets → supplyShocks → competitors → finance → scoring → observation. `runTick` (`:80-106`) advances the clock first, threads `completedClock` (`:91-94`), runs systems in order (`:99-101`) and validates invariants by default (`:102-104`). `assertSameSystemSet` (`:113-127`) rejects missing/extra names; `validateSystemOrder` (`:130-149`) rejects unknown/duplicate/out-of-order.
- `src/farmbench/engine/systems.ts#standardSystemNames` is the single expected set (`lat.md/design-decisions.md:23-25`).
- `src/farmbench/core/canonical.ts:37-45` — `canonicalHash` prefixes `farmbench-canonical-json-v1\0`. `encode` (`:63-163`) sorts object keys, `Map` keys and `Set` values with `compareStrings` (`:165-168`). `compareCodeUnits` (`:179-181`) compares raw UTF-16 code units and its doc comment explicitly forbids `localeCompare` for anything reaching a hash, prompt, transcript, bundle or leaderboard.
- `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` and `season/manifests.ts#sealManifestContentHashes` sort attempts by `runId` before hashing (`lat.md/provenance-integrity.md:25,31`); `season/orchestration.ts:408-414` sorts outcomes by `runId` with an explicit code-unit comparison.

## Runtime-probed

`bun run golden` EXIT=0; `bun run reference:check` EXIT=0; `bun test tests/unit/rng-isolation.test.ts tests/unit/parallel-determinism.test.ts` → 10 pass / 0 fail (with `core/errors.test.ts` in the same run). These gates pin whole-run identity and parallel parity.

## Finding — locale-dependent ordering in a "Canonical" helper (source-verified)

`src/farmbench/engine/varieties.ts:320-326` — `rankVarietiesCanonical` sorts its result with:

```
right.expectedYieldFactor - left.expectedYieldFactor ||
left.id.localeCompare(right.id)
```

`localeCompare` is ICU/locale-sensitive, contrary to `canonical.ts:174-177`. The helper is consumed at `src/farmbench/tools/registry-work-order-planting.ts:1297` as `data.rankedVarieties` in a planting tool result; `dispatcher.ts#boundToolResultData` attaches a `canonicalHash` digest to tool payloads and `recordTranscriptEntry` stores the error/tool-call record (`dispatcher.ts:887-900`). Therefore the ordering can change agent-visible payload bytes and their digest across hosts when two varieties tie on `expectedYieldFactor`. It does **not** feed `FarmState` or `canonicalHash(state)`, so whole-run hashes remain stable — `bun run golden` passing is consistent with this.

## Proposed fixes

F1 in [findings-and-fixes.md](findings-and-fixes.md).
