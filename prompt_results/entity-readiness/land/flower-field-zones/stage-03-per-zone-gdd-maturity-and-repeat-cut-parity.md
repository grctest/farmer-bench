# Stage 03 — Per-zone GDD, maturity and repeat-cut parity

**Stage verdict:** Per-zone GDD and cut counter live on a generic target; parity unenforced (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C` | `crop-zones.ts:132-165` | source-verified |
| `advanceZoneTick`/`advanceAllZones`, `isZoneMature`, `remainingSeasonGdd` | `crop-zones.ts` (live in `agronomy.ts`) | source-verified |
| Cut counter 1–4 persisted and incremented | `crop-zones.ts:489-512,1069-1072` | source-verified |
| Four-cut parity enforced across zones | no guard in `advanceAllZones`/`planHarvestFanout` | **F-07** — source-verified |
| Flower GDD target sources | flower crops absent from GDD tables; 1200/10 fallback | **F-11** — source-verified |

**Trace:** weather → `advanceAllZones` → per-zone `gddAccrued` vs target → `isZoneMature` → `flowering` → cut gate. The GDD clock is Celsius and live, but flower zones use an uncalibrated fallback.

**Findings:** [F-07](../findings-and-fixes.md), [F-11](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `crop-zones.ts#zoneStandPlanterParity / #harvestZone`, `realism/zone-nav.ts#zoneCropValues`. No dispatcher probe, live provider, `bun test` or full suite was run.
