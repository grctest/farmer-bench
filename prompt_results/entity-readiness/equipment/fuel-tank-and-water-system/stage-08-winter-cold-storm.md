# Stage 8 - Winter, cold and storm exposure

Verdict: **Fully functional** (source-verified; FS-01/FS-02 qualify failure supply).

## Claim under test

Winter is the defining water hazard and storms/floods the tank hazard. `waterFreezeFraction` rises from persisted cold so stock water freezes unless `waterSystemStatus` reflects a heated trough or a rotation that avoids refusal; `protectAssetsFromFlood` is reachable for a flooded tank or pump; storm damage changes condition; the freeze is observable with a recoverable path before livestock are without water or fuel is lost.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Freeze | `waterFreezeFraction(tMinC, heated)` 102-116 from daily weather; heated troughs stored in `waterOps` and priced | source-verified |
| Stock-water refusal | `checkStockWater` (`water-operations.ts` 549-600): frozen fraction, `clear = frozen < 0.25`, ice-breaking cost, always-disclosed frozen notice | source-verified |
| Rotation | Paddock water heating (`grazing.ts` 470, 560) and housing moves let a herd avoid a frozen point | source-verified |
| Storm | `applyStructureWeatherDamage` (40% cap) at `events.ts` 1190-1204 | source-verified |
| Flood | 15% exposure + runoff band; `protect_flood_assets` (`registry/infrastructure.ts` 818+, 895) | source-verified |
| Recovery | Heat troughs, rotate, break ice, protect, repair | source-verified |
| Observability | Frozen-water notice, structure-damage notice, status tools | source-verified |

## Notes

- A heated trough sets freeze fraction to zero regardless of temperature; that is the designed mitigation and it is paid for.
- Flood protection covers structures, machines and infrastructure assets; the tank and water system are structures, so they are covered.
