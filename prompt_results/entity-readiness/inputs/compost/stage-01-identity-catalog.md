# Stage — Identity and catalog (compost (Finished compost, 4,200¢/acre))

`AMENDMENT_PROFILES` is an engine profile, and — unlike the prompt premise for a pure engine profile — each id is **also a validated catalog product** in `soil_amendment.json` with a mirroring price. Two independent price authorities exist (finding price).

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Profile identity | AMENDMENT_PROFILES (soil-amendments.ts:25-62); `AMENDMENT_PROFILES#compost` (soil-amendments.ts:26-34): cost 4,200¢/acre, uptake 1.04, water +0.08, N 18 kg/ha, 365-day authored duration. | source-verified | present |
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

**Confirmed already fixed (source-verified pass):** the long-duration expiry work is present — `durationDays`, `untilYearIndex`, `amendmentDurationDays` and `amendmentEndOrdinal` (soil-amendments.ts:94-130) keep a 730-day record from shrinking to the 730-capped `untilDay` stamp. No stale finding was newly resolved in this re-run; the findings indexed in `findings-and-fixes.md` remain open in current source.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, full check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
