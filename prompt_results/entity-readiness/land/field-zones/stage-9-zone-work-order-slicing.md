# Stage 9 — Zone work-order slicing (field zones)

Verdict: **Fully functional** [source-verified].

- `zoneWorkOrderSlice`/`zoneSpray` bind orders to zones through `parseZoneScope` and `planPlantFanout`/`planHarvestFanout`; `checkZoneSprayBlocks` refuses blocked zones using `BLOCKING_LABEL_REASONS` (`PHI`, `REI`, `PLANT_BACK`, `BUFFER`) while rate/wind/pollinator cuts stay advisory.
- A zonal order keeps its zone scope; mixed fields emit a notice.
- Trace: `zone-fanout.ts`, `tools/work-order-label-checks.ts#checkZoneSprayBlocks`.
