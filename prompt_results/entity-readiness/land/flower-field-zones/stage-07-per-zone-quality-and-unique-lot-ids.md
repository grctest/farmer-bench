# Stage 07 — Per-zone quality and unique lot IDs

**Stage verdict:** Grade is state-derived; unique-per-cut lot ID missing (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| Cut mints lot id encoding field, zone, crop | `crop-zones.ts:1001` | source-verified |
| Lot id encodes cut number | absent (`:1001`) | **F-07** — source-verified |
| Florist grade a/b/c/cull from persisted stem quality | `crop-zone-commit.ts:352-386`, `flower-quality.ts` | source-verified |
| Cull from zone 1 cannot be sold as grade a from zone 2 | zone id in lot id + state grade overlay | source-verified (partial: cut provenance weak) |
| `appendZoneHistory` keeps grade/cut/zone together | skipped for non-final cuts (`:1031-1044`) | **F-07** — source-verified |

**Trace:** `flowerQuality` overlay → `ZoneCommodityLot` grade → sale → ledger. Zone identity is bound in the lot id; cut identity is not, so per-cut grade provenance is lost across a zone's repeat cuts.

**Findings:** [F-07](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `soil.ts#slopePctForField / #coverFractionForField / #runoffForField / #nitrateLeachingKgHa`, `water-rights.ts#withFieldSetbacks`. No dispatcher probe, live provider, `bun test` or full suite was run.
