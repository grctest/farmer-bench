# Verification — named constants extraction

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

616 `.ts` files parsed with the TypeScript compiler API; 1,295 numeric literals in comparison positions (excluding 0/1) were enumerated, then filtered by hand against the frozen sets in `lat.md/design-decisions.md`, `lat.md/core-primitives.md`, `lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md` and `lat.md/error-model.md`. Candidate sites were opened in source before proposals were written.

## Not run

`bun run types`, `bun run lint`, `bun run check`, `bun run reference:check`, `bun run golden`, all CLI probes. No runtime probe of the reference year or golden hashes was performed; no seed-dependent reproduction was attempted. No live model provider was invoked.

No repository file was modified, so there is no post-extraction tree to verify. Proposed symbols do not yet exist in source, which is why no new wiki links were added (they would fail `lat check`).
