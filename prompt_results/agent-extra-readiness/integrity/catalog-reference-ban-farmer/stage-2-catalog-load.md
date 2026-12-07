# Stage 2 - Catalog load

Trace `hashCatalogBundle` to confirm a bundle has a stable identity independent of state.

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `catalog/loader.ts#hashCatalogBundle` (exported, `public/catalog.ts:72`) |
| Reachable | Yes | source-verified | called by `buildCatalogBundle`, `loadCatalogBundle`, `runner/difficulty.ts:187` |
| Executed | Yes | source-verified | every bundle build |
| Effective | Yes | source-verified | hashes every domain table plus provenance |
| Repeatable/economical | Mostly | source-verified | recomputed on each cached load (`loader.ts:213`) |

## Stage trace

- Tool/schema: no direct tool; catalog hash reaches the agent through run provenance.
- Registration/availability: `hashCatalogBundle` exported from `public/catalog.ts`.
- Handler: `hashCatalogBundle(bundle)` = `canonicalHash({ ...all tables, provenance })` (`loader.ts:401-437`).
- Engine mutation: none; catalog is frozen (`freezeCatalogBundle`, `loader.ts:322`).
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: run records carry `catalogHash` (`facade.ts:223`), and `restoreRun` refuses a mismatched hash (`facade.ts:262-266`).
- Observation/alert: catalog hash appears in run provenance.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/catalog/loader.ts#hashCatalogBundle`.
- Evidence class: source-verified.

## Assessment

Bundle identity is content-derived and independent of farm state, and it is bound to the run at creation and checked on restore. This is the mechanism that makes a catalog edit visible rather than silent. Minor inefficiency: `loadCatalogBundle` re-hashes the cached bundle on every call (`loader.ts:213`) to validate cache identity, which is O(catalog) per load; not a correctness defect.
