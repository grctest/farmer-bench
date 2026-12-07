# Stage 3: Per-zone GDD, maturity and repeat-cut parity

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| GDD targets table | `crop-zones.ts:136-152` `ZONE_GDD_TARGETS` — **no flower entries** | source-verified |
| Base temp table | `crop-zones.ts:155-171` `ZONE_GDD_BASE_C` — **no flower entries** | source-verified |
| Target/base resolution | `crop-zones.ts:504-505` `input.gddTarget ?? ZONE_GDD_TARGETS[cropId] ?? 1200`, `input.baseTempC ?? ZONE_GDD_BASE_C[cropId] ?? 10` | source-verified |
| Advance | `crop-zones.ts:653-692` `advanceZoneTick`, `:696-701` `advanceAllZones` | source-verified |
| Mature | `crop-zones.ts:704-708` `isZoneMature` | source-verified |
| Flower harvest gate | `crop-zones.ts:717-728` `isZoneHarvestReady` → `flowerStandHarvestReady` | source-verified |
| Remaining GDD | `crop-zones.ts:766-779` `remainingSeasonGdd` | source-verified |
| Per-zone cut counter | `crop-zones.ts:1199-1202` `flowerCutting: { ...flowerCycle, cutsThisYear: +1 }` | source-verified |
| Cut counter persistence | `crop-zones.ts:1046-1056,1162-1164` read/gate; `1199-1202` write | source-verified |
| Final-cut fallow | `crop-zones.ts:1181-1209` | source-verified |
| Catalog cutting plan | `crop-zone-commit.ts:370-377` passes `catalogCrop.cutting` | source-verified |

Each zone carries its own `flowerCutting` counter and advances independently; a
prior cut resets that zone's thermal cycle and quality integral but keeps its cut
counter (`crop-zones.ts:1177-1204`). A field-level-only harvest that ignored
counters does **not** exist here.

Gap: `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C` have no flower entries, so a caller that
omits `gddTarget`/`baseTempC` silently gets 1200 GDD / 10 °C (F-02). The live
commit passes catalog-derived values when available, so this is a robustness gap,
not a proven wrong value.

Gap: there is no cross-zone parity guard — zones may desync (F-03).

Stage 3 verdict: **partially functional**.
