# Registry and catalog memoization

## Scope

Catalog bundles, tool schemas and handler argument surfaces may be memoized, but the cached objects must be immutable or keyed, and must never be mutated per session.

Design anchors: `lat.md/catalog.md` ("Catalog cache"), `lat.md/design-decisions.md` ("Resource discipline"), `lat.md/runner-internals.md` ("Guards, limits, and validation").

## Source verified

- `src/farmbench/catalog/loader.ts` keeps one process cache (`catalogCache`, line 164). A hit requires matching file fingerprint, re-computed bundle hash and provenance hash (lines 234-240); `fresh` bypasses the cache but still returns a frozen bundle (lines 344-349). `clearCatalogCache()` (line 220) resets it for tests.
- `src/farmbench/tools/registry.ts#validationSchemaFor` (line 261) caches a closed schema per `${domain}:${closed}`; callers spread it into a new object at the use site (lines 922, 932) rather than mutating the cached value.
- `src/farmbench/tools/input-schema-fallbacks.ts#handlerArgSurfaceFor` (line 869) caches a `Set` per `${strict}:${name}` (line 863) and returns the cached reference.
- `src/farmbench/runner/tool-validation.ts#TOOL_ARG_VALIDATORS` keys compiled Ajv validators by schema object identity; `src/farmbench/catalog/validate.ts` does the same for catalog schemas.

## Runtime probe (2026-12-29)

Script: `/tmp/cache-isolation-probe.ts`.

| Observation | Value |
|---|---|
| `loadCatalogBundle()` twice | same object identity; hash `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822` |
| `loadCatalogBundle({ fresh: true })` | different object, same hash (`freshSameHash: true`) |
| Bundle immutability | `Object.isFrozen(bundle) === true`, `crops` frozen; attempted `crops = []` throws `TypeError: Attempted to assign to readonly property.` |
| `handlerArgSurfaceFor('plant_crop')` twice | same cached `Set` reference, size `604` |
| Cached surface mutability | `Object.isFrozen(surface) === false` (F-04) |

State changes: none. No session can mutate the catalog bundle; a mutated cache would require a caller to write into the returned `Set`, which no current caller does.

Rejection codes: the only rejection observed is the JavaScript `TypeError` on an attempted frozen-catalog write. Tool calls returned `code: "OK"`.

Score effect: none. The catalog hash is unchanged across cached and fresh loads.

## Status

- Evidence class: `runtime-probed`
- Outcome: **Pass with caveat** — catalog immutable and hash-keyed; `SURFACE_CACHE` returns a mutable shared `Set` (F-04, low).
