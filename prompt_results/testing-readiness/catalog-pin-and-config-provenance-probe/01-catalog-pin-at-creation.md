# 01 — Pin at creation

## Scope

`createRun` records the catalog hash and every open/restore path refuses a mismatched hash.

## Design basis

- `lat.md/provenance-integrity.md` — canonical hashing and manifests bind state, scores and archives into one verifiable chain.
- `lat.md/runner-internals.md` — `createRunResultRecord` and `buildResultProvenance` pin `catalogHash` in result-provenance identity.
- `lat.md/design-decisions.md` — a different catalog is a different comparison surface, so mixed runs must not share a board.

## Code reality

- `src/farmbench/engine/facade.ts#createRun` (line 146) loads `options.catalog ?? loadCatalogBundle()` and records `catalogHash: catalog.hash` at line 226. `FarmRun` returns both `catalogHash` and the frozen catalog.
- `src/farmbench/engine/facade.ts#restoreRun` (line 263) compares `options.catalogHash !== catalog.hash` and throws `TypeError: run snapshot catalog hash does not match loaded catalog`.
- `src/farmbench/runner/dispatcher.ts#createSession` (line 416) calls `assertCatalogHashMatches` (line 406), which throws `TypeError: run catalog hash ... does not match loaded catalog ...: replay/resume requires the catalog the run was created with`.
- `src/farmbench/catalog/loader.ts#loadCatalogBundle` (line 225) computes the hash through `hashCatalogBundle` (line 510); `loadCatalogBundle` also reconciles a cached bundle against its stored hash before reuse.
- `src/farmbench/core/canonical.ts#canonicalHash` (line 68) is the domain-prefixed digest used for state and manifest hashes.
- Gap: `createRun` trusts a caller-supplied `catalog.hash` instead of recomputing `hashCatalogBundle(catalog)` (F-03).
- Gap: `assertCatalogHashMatches` accepts an absent `recorded` hash (`recorded === undefined`), so a legacy run with no pin would open against any catalog (F-07).

## Runtime probe

Fixed seed `1`; shipped catalog hash `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`.

| Observation | Result |
|---|---|
| `createRun.catalogHash === loadCatalogBundle().hash` | `true` |
| Catalog hash is 64 lowercase hex chars | `true` |
| `restoreRun` with the matching pin | accepted |
| `restoreRun` with a changed catalog | `TypeError: run snapshot catalog hash does not match loaded catalog` |
| `createSession` after one phase with a changed catalog | `TypeError: run catalog hash 052868… does not match loaded catalog e072…: replay/resume requires the catalog the run was created with` |
| `createRun` with a cloned catalog whose declared `hash` was forged to `f`×64 | run recorded the forged hash (`true`) — F-03 |

## Observed state changes and score effects

- Refusals occur before a `FarmRun` is returned or a session is opened; no state mutation and no score is produced.
- The probe did not mutate the repository catalog; the changed bundle was an in-memory deep clone with a recomputed hash.

## Evidence class and outcome

- `runtime-probed` (pin recording, restore refusal, session refusal)
- `source-verified` (gaps F-03 and F-07)
- **Outcome: PASS on the core pin guarantee, with findings F-03 and F-07.**
