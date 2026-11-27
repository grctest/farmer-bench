# Step 3 — Preserve canonical shape

Omit absent extended keys exactly as before so standard-run hashes stay legacy-identical; never write `undefined` keys.

## Source-verified

`src/farmbench/core/canonical.ts:139-157` serializes plain objects by iterating `Object.keys(record)` and encoding each own data property. It does not synthesize missing keys. It also rejects symbol keys, accessors, non-plain prototypes and the reserved `$farmbenchType` tag (`:129-145`), so an invalid shape fails loudly rather than hashing silently.

`src/farmbench/engine/state/types.ts#FarmState` declares extended systems as optional (`lat.md/state-model.md:5,11`), and state writers use conditional spreads — e.g. `src/farmbench/runner/dispatcher.ts:638-647` adds the `advisory` field only when `roundsLeft === 1`, and `session-snapshot.ts:93-98` adds `checkpoint` only when persistence exists. `lat.md/code-quality-improvements.md:23` records that state updates omit absent optional keys instead of writing `undefined` values so `snapshot()`/`stateHash()` cannot throw on newborn-expiry or molt-recovery branches.

`src/farmbench/engine/run-config.ts:318-337` `isCanonicalStandardConfig` prevents stamping a canonical standard config onto hashed state, keeping an explicitly selected default bit-identical (`lat.md/architecture.md:23`).

## Runtime-probed

```
$ bun run golden           EXIT=0   (fixtures match; standard no-op run hashes unchanged)
$ bun run reference:check  EXIT=0
```

`bun run golden` covers 1,460 ticks across 4 shards; it would fail on a newly emitted `undefined` key or a changed key set.

## Proposed changes

None. Any future immutability refactor must keep the conditional-spread style; do not replace it with `{ ...state, newKey: undefined }` (F3 as a guardrail, not a current defect).
