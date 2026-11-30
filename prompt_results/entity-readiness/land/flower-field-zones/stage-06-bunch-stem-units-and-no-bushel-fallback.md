# Stage 06 — Bunch/stem units and the no-bushel-fallback rule

**Stage verdict:** Functional; dated bushel-fallback Critical finding resolved (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `harvestZone` produces integer bunch/stem quantity | `crop-zones.ts:1001-1010` (`FLOWER_SALE_UNIT`) | source-verified |
| `ZoneCommodityLot` carries unit/quantity | `crop-zones.ts:1026-1029` | source-verified |
| No `ZONE_CATALOG_MAX_YIELD_BU_AC`/test-weight fallback | `crop-zones.ts:1003-1006` sets `testWeight: null`; `crop-zone-commit.ts:398-405` uses `flowerBunchesToPounds` | source-verified |
| Residue math does not mint from generic ton fallback | `crop-zone-commit.ts:394-405` | source-verified |

**Trace:** `harvestZone` → `ZoneCommodityLot` (bunch unit) → sale path → ledger. `grainGradeAfterStorageDays` is not applied to flower lots (flower grade rides on `flowerQuality` overlay).

**Findings:** none. Cut-ordinal provenance gap is [F-07](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `scoring.ts#computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.
