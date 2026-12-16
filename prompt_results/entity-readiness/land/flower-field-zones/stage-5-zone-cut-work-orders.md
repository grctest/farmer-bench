# Stage 5 — Zone-scoped cut work orders (flower field zones)

Verdict: **Partially functional** [source-verified].

- `planHarvestFanout`/`parseZoneScope` produce per-zone orders; `WORK_ORDER_OPERATIONS` admits flower cut work and `SPECIALTY_FOR_OPERATION` binds a qualified crew/cutter (F-08 resolved: `cut_flowers` binds `flower_cutter`); a zone not at bloom or outside its window is refused.
- **Gap FFZ-01 (High)**: the zoned cut path in `crop-zones.ts#harvestZone` does not call `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, while the whole-field completion path does (`crop-completion.ts:1436`). A zoned flower cut can therefore bypass the cooler requirement.
- Trace: `zone-fanout.ts`, `scheduler/work-orders.ts`, `crop-completion.ts:1436`.
