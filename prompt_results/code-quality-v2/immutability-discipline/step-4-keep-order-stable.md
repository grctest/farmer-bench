# Step 4 — Keep order stable

Do not reorder object keys or array elements during a rewrite; hash order is fixed and observable.

## Source-verified ordering authorities

- `src/farmbench/core/canonical.ts:146` sorts object keys through `compareStrings` → `compareCodeUnits` (`:165-181`), so insertion order does not affect a hash. `Map` entries (`:114`) and `Set` values (`:126`) are sorted the same way.
- `src/farmbench/engine/tick.ts:26-43,130-149` fixes and validates system order.
- `src/farmbench/season/orchestration.ts:408-414` sorts outcomes by `runId` with an explicit code-unit comparison; `lat.md/provenance-integrity.md:31` records `sealManifestContentHashes` sorting attempts by `runId`.
- `src/farmbench/runner/session-snapshot.ts:141-144` restores the grid store by clearing and re-setting entries; the insertion order therefore changes on rollback, but grid serialization sorts layer names before encoding (`lat.md/persistence-formats.md:55`), so the persisted hash is unaffected.

## Runtime-probed

`bun run golden` EXIT=0 and `bun run reference:check` EXIT=0 (same evidence block as step 3). These would detect a reordering that changes canonical bytes.

## Caveat

Ordering that reaches **tool payload digests** is not fully code-unit stable: `src/farmbench/engine/varieties.ts:324` uses `localeCompare` in `rankVarietiesCanonical` (see determinism audit F1). That path does not mutate or hash `FarmState`, so it does not violate this immutability step, but it is a live ordering seam worth tracking.

## Proposed changes

None for state ordering. Cross-reference determinism audit F1 if a broader ordering cleanup is scheduled.
