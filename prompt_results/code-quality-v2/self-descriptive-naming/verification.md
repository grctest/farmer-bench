# Verification — self-descriptive naming

## Environment

`bun`: MISSING. `node`: v26.13.1. `typescript`: 6.0.3. `lat` CLI: `node_modules/.bin/lat`. `git status --short`: clean before and after.

## Runtime-probed

```
$ ./node_modules/.bin/lat check
All checks passed in 29.7s
(exit 0)

$ ./node_modules/.bin/tsc --noEmit
(exit 0, no output)

$ ./node_modules/.bin/biome check src tests scripts
(exit 0; 464 non-fatal warning lines)
```

## Static scan

616 `.ts` files parsed with the TypeScript compiler API; 1,271 parameter/local names matched the vague-name heuristic. Each high-signal candidate was opened in source before being proposed; the remainder were classified as legitimate generic helpers and excluded.

`src/farmbench/api-manifest.json` read: `schemaVersion: 1`, `exports`, `fingerprint` — used to justify the no-public-rename rule, not recomputed.

## Not run

`bun run types`, `bun run lint`, `bun run check`, `bun run golden`, `bun run reference:check`, `bun run farmbench --help`. No golden hash or reference-year value was measured; no seed-dependent behavior was reproduced. No live model provider was invoked.

No source was modified, so there is no post-rename tree to validate; this ledger is the baseline for the future implementation pass.
