# Audit index — 05-zone-rollup-farmer

**Prompt:** `prompts/extra-prompts/spatial/05-zone-rollup-farmer.md`  
**Lens:** Cell quality rolls into zone means, field quality and NAV.  
**Verdict:** PARTIAL — acreage weighting and scoring linkage live; within-zone dilution and observability missing

## Evidence legend

- **source-verified** — file/symbol traced in current `src/` with a named live caller chain.
- **runtime-probed** — freshly re-run against current source with `--seed 1` (or a module-level probe importing current symbols).
- **committed-artifact** — pre-existing committed probe output retained as evidence; not re-run this audit.

## Stage index

| Doc | Stage | Verdict |
|---|---|---|
| 01-orientation.md | Orientation — zone state, acreage, field quality, NAV | Gap: zone quality unreadable |
| 02-cell-quality.md | Cell quality | Works |
| 03-zone-means.md | Zone means | Broken — within-zone dilution |
| 04-uneven-zones.md | Uneven zones | Works between zones, not within |
| 05-zone-value.md | Zone value | Works (live in scoring) |
| 06-field-quality-and-nav.md | Field quality and NAV | Works structurally; NAV delta not probed |
| 07-live-callers.md | Live callers | Mixed |
| 08-evidence-and-settlement.md | Evidence and settlement | Gap — no seeded NAV delta |

## What works

- `qDayForCell` (`spatial-nutrients-spray-health.ts:1164`) is a bounded GDD-weighted geometric blend that throws unless sensitivities sum to 1 (source-verified).
- `rollupZoneScalars` (`field-zones.ts:249`) weights zone scalars by acreage and is live via `buildFieldZonesFromSamples:544` (source-verified).
- `zoneCropValues` (`realism/zone-nav.ts:20`) is consumed in production by `scoring.ts#cropAssetValues:1103` → `computeNav`/`scoreFarmRun` (source-verified).
- `createRollupCache` (`rollup-cache.ts:54`) is live at `grid-tick.ts:256`; `cachedZoneMean` is used by `get_grid_status` (`tools/registry/grid.ts:60`); memoization does not change weighting (source-verified).
- Field quality reaches scoring via `gridQualityFactorFor` and `qDayByZone` (source-verified).

## Open findings

| ID | Severity | Summary |
|---|---|---|
| F1 | High | Zone means average unworked cells ([0.3,1] → 0.65, not 0.30) |
| F2 | Medium | qDayByZone/nutrientQByZone not exposed by any tool |
| F3 | Low | cachedFieldRollup unwired; memo covers read path only |
| F4 | Low | No runtime-probed NAV delta from a zone-quality change |

## Now-fixed / resolved

- **Prior "zoneCropValues is test-only" claim is stale** — `scoring.ts#cropAssetValues:1103` calls `zoneCropValues` in production; `computeNav:757` and `scoreFarmRun:968` consume the result (source-verified). Keep a regression test guarding the scoring call. (source-verified)
- **Acreage weighting between zones verified** — `qDayRollup:1214-1220` weights zone means by `zoneAcres` and `rollupZoneScalars` (`field-zones.ts:249`) weights by acreage; the remaining defect is within-zone dilution (F1). (source-verified)

Acreage weighting and the scoring link are live. Blockers are within-zone dilution (F1), unreadable zone quality (F2) and no seeded NAV delta (F4).

See `findings-and-fixes.md` for exact file/symbol fixes and caller chains.
