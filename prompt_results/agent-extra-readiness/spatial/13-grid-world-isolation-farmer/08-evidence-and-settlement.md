# Stage 8 — Evidence and settlement

Isolation is real and runtime-proven at world level; agent visibility and resumed-session coverage are the open items. `[SOURCE][RUNTIME]`

## Verified

- Factory-owned world/store/cache, `seed::fieldId` keys, scoped version bumps, cache keys with scope, WeakRef disposal (stages 2–7). `[SOURCE][RUNTIME]`
- `bun test tests/unit/parallel-rollup-cache.test.ts` → 6 pass / 0 fail (25 expects). `[RUNTIME][ARTIFACT]`

## Open

- No checksum/scope/cache version in agent observation (F1).
- `createSession({gridSnapshots})` has no production caller, so a resumed world cannot be exercised through the public runner (F2).
- World-less tick fallback shares `globalRollupCache`, and the doc's "only" claim is inaccurate (F3).
- `cachedFieldRollup` has no live reader (F4).
- No two-session full-season interleaving probe (F5).

## Fix order

F1 (agent telemetry) → F2 (resume path) → F3 (require world / correct doc) → F4 (cache helper wiring) → F5 (integration test). See [findings-and-fixes.md](findings-and-fixes.md).
