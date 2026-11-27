# Step 2 — Draw addressing

Confirm each draw is keyed by seed, stream, day, phase and index so weather on day *d* is stable when another domain adds/removes draws.

## Source-verified addressing chain

`src/farmbench/core/rng.ts`:

- `drawUniform(seed, stream, day, phase, index)` at `:180-214` calls `validateCoordinates`, builds a framed prefix from `prefixBytes(seed, stream)` and frames `day`, `phase`, `index` as three more length-prefixed parts, then BLAKE2b's the input at `dkLen: 8` and maps the high 53 bits to `[0,1)`.
- `prefixBytes` (`:149-172`) caches only the `(seed, stream)` prefix in an insertion-ordered `Map` capped at `MAX_PREFIX_CACHE_ENTRIES = 1024` with oldest-first eviction (`:128-131,166-170`). The suffix is re-framed per draw, so cache state cannot perturb values.
- `uniform` (`:98-106`) is a thin wrapper; there is no mutable generator state. `normal`, `logNormal`, `bernoulli`, `choice`, `poisson`, `gamma`, `beta` (`:217-555`) derive from the same stateless primitive.
- `rngPhaseCoordinate(yearIndex, phase, entityType, entityId)` (`:109-122`) folds entity identity into the *phase* coordinate with JSON framing and rejects empty parts/non-safe year indices.

`lat.md/simulation.md:29-31` and `lat.md/design-decisions.md:15-17` match this implementation; the "roughly eighty fixed names" claim is consistent with the 80-entry tuple.

## Runtime-probed isolation

Two fresh Bun processes each computed 7 sampled days of `uniform('1','weather',d,'day',0)`, `uniform('1','markets',d,'day',0)` and `uniform('1','events',d,'day',0)` plus a canonical hash. `diff -u` was empty:

```
day 1:   weather .9758386907076724  markets .03638015053264132  events .20392319745232612
day 30:  weather .6554151092592452  markets .7173859896602303   events .3565408999987313
day 90:  weather .7559628306608029  markets .006445755255642949 events .6834590292297456
day 180: weather .688328854153449   markets .9450918137179867   events .41483748462878023
day 270: weather .471093904346238   markets .06392060007634193  events .7863177402782233
day 365: weather .5162373312578273  markets .5054777261767156   events .30459055309962446
HASH ae2e9bdca5df0ab524621e18f2ca0b6638e48e0bb32ea172fc6fd7a6df4af8b4  (both runs)
```

Because draws are stateless and addressed independently, adding a draw to `events` cannot change `weather`; no sequential generator cursor exists to perturb.

## Proposed fixes

None for draw addressing. See F2/F3 for the remaining non-RNG seams.
