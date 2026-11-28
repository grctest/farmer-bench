# Stage — Identity and catalog (mycorrhizal_inoculant / seed_treatment (2,600¢ / 1,500¢ per acre))

`AMENDMENT_PROFILES` is an engine profile, and — unlike the prompt premise for a pure engine profile — each id is **also a validated catalog product** in `soil_amendment.json` with a mirroring price. Two independent price authorities exist (finding price).

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Profile identity | AMENDMENT_PROFILES (soil-amendments.ts:25-62); `AMENDMENT_PROFILES#mycorrhizal_inoculant` (1.12 uptake, 120 d) and `#seed_treatment` (1.05 uptake, 60 d), soil-amendments.ts:44-61; both N 0, water 0. Bounds `MAX_AMENDMENTS_PER_FIELD = 6`, `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2` (:68-71). | source-verified | present |
| Catalog SKU | catalog/data/products/soil_amendment.json (compost/biochar/mycorrhizal_inoculant/seed_treatment) | source-verified | present |
| Catalog schema | catalog/products.ts#ProductCatalogSchema (177), #loadProductCatalog (211); catalog/schemas.ts#CROP_IDS | source-verified | present |
| Isolation | isAmendmentId (soil-amendments.ts:74); neutral factors when no records (:342-369) | source-verified | present |

## End-to-end trace

- **Public tool/action:** Read-only `get_amendment_status` (registry/soil-amendments.ts:49); catalog loaded via `loadProductCatalog`.
- **Registration/availability:** Single entry per amendment tool; `TOOL_REGISTRY` (:578), `providerVisibleTools` (:736), `availableToolsForState` (:714). `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:578) is the single ordered registry; `providerVisibleTools` (:736) and `exportToolSchemas` (:802) expose the provider surface; `availableToolsForState` (:714) applies the state/phase predicate and `findTool` (:674) resolves names. The dispatcher (`invokeTool`, src/farmbench/runner/dispatcher.ts:835; `availableToolsForState` call at :496) validates (`validateToolArgs`) and normalizes (`normalizeToolArgKeys`) arguments before dispatch.
- **Handler:** Catalog load validates price/units; `applySoilAmendment` resolves the engine profile by `amendmentId`.
- **Engine mutation:** None at identity stage; profile constants are pure data.
- **Scheduler/Night:** Not applicable.
- **Persisted state/invariants:** No state write at identity stage; catalog is reference data detached at commit boundary.
- **Observation:** Status tool reports active records and factors; no catalog-price disclosure.
- **Ledger/NAV:** None at identity stage.

## Related findings

- F price (duplicated authority).

## Resolved / now-fixed since prior audit

**Confirmed live (source-verified pass):** `recordPrepaidAmendment` (soil-amendments.ts:303-339) lets a treated seed lot carry its biological into planting without a second charge, and shares the same `durationDays` window logic. No stale finding newly resolved in this re-run; open findings are indexed in `findings-and-fixes.md`.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, full check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
