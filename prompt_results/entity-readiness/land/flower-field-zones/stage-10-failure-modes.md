# Stage 10 — Failure modes and recovery (flower field zones)

Verdict: **Fully functional** [source-verified].

- Zone count out of bounds, out-of-range potential, acre mismatch, wrong crop, missing seed lot, immature zone, cut counter out of range and blocked spray are refused by `assertFieldZones`, `validateZonePlant`, `harvestZone` and `checkZoneSprayBlocks` with specific codes; failures leave the field unchanged.
- A duplicate or forged lot id cannot mint because ids are engine-generated per zone/cut; a stale zone after disposal is rejected by the stand/zone checks.
- Trace: `crop-zones.ts`, `field-zones.ts`, `work-order-label-checks.ts`.
