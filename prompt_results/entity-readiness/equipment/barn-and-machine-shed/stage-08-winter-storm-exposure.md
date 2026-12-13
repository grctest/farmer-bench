# Stage 8 - Winter, cold and storm exposure

Verdict: **Partially functional** (source-verified). Finding BS-01.

## Claim under test

Winter is the test of the machine shed, storms/floods of the barn. A storm raises `stormDamagePct` up to 40% and a flood applies 15% exposure through live callers; `protectAssetsFromFlood` is reachable; covered winter lay-up reduces machine condition loss versus outside storage; the event is observable and recoverable (protect, repair, relocate).

## Trace

| Element | Evidence | Class |
|---|---|---|
| Storm on structures | `applyStructureWeatherDamage` (40% cap), caller `events.ts` 1190-1204; notice with repair tool | source-verified |
| Flood | 15% exposure (+ runoff band), `protect_flood_assets` tool; protection stamps dated | source-verified |
| Machine in shed vs outside | Laid-up machine with a standing shed takes no storm write-down (`machineStormSheltered`) and no cold soak (`layUpCoverActive`); an outside machine takes both (`applyMachineStormDamage`, `applyMachineColdExposure`) | source-verified |
| Recovery | `repair_structure`, `repair_infrastructure_asset`, `protect_flood_assets`, `draw_machine_from_layup`/`lay_up_machine` | source-verified |
| Observability | Storm/damage notices, cold-exposure notices, `machine:laid_up` alert | source-verified |

## Notes

- The main shelter behaviour is real and symmetric (laid-up spared, exposed damaged).
- BS-01: a laidUp machine with no shed reference is spared by both shelter checks, which is the remaining hole in the "cover must be a real structure" rule.
- No runtime weather event was probed.
