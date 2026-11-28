# Stage 3 — Drainage assist

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/infrastructure.ts#infrastructureToolEntries, tools/registry/water-operations.ts#waterOpsToolEntries; schema: tile/water-outlet ids | source-verified |
| Reachable | Partially functional | infrastructure/water domain | source-verified |
| Executed | Partially functional | installTile, dailyTileDrainageMm, drainageTrafficabilityGain, drainedWaterloggingFactor, tileBlowoutProbability, applyTileBlowout, repairTileBlowout, effectiveDrainageCoefficientMmPerDay (engine/tile-drainage.ts); Night caller: Night drainage in agronomy-field-weather.ts:154 | source-verified |
| Effective | Partially functional | Installation cost, daily drainage, trafficability gain, blowout/repair, waterway constraints | source-verified |
| Observable and recoverable | Partially functional | NOTICE-TILE-BLOWOUT at agronomy-field-weather.ts:156; source symbols: tools/registry/infrastructure.ts#infrastructureToolEntries, tools/registry/water-operations.ts#waterOpsToolEntries | source-verified |
| Settled and durable | Partially functional | Install/repair ledger posting; state/invariants: Tile seam persisted | source-verified |
| Repeatable and economical | Partially functional | applyTileBlowout now emits NOTICE-TILE-BLOWOUT with the field/day in agronomy-field-weather.ts:156; stale CT-03 'no blowout notice' is resolved. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | install_tile (*; blocked in Night), manage_water_ops outlet/block/unblock (M/A/E), repair_tile (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | tile/water-outlet ids | source-verified |
| Registration entry (exactly one) | tools/registry/infrastructure.ts#infrastructureToolEntries, tools/registry/water-operations.ts#waterOpsToolEntries | source-verified |
| Availability predicate | infrastructure/water domain | source-verified |
| Handler | installTile, dailyTileDrainageMm, drainageTrafficabilityGain, drainedWaterloggingFactor, tileBlowoutProbability, applyTileBlowout, repairTileBlowout, effectiveDrainageCoefficientMmPerDay (engine/tile-drainage.ts) | source-verified |
| Engine mutation | Installation cost, daily drainage, trafficability gain, blowout/repair, waterway constraints | source-verified |
| Scheduler / Night caller | Night drainage in agronomy-field-weather.ts:154 | source-verified |
| Persisted state and invariants | Tile seam persisted | source-verified |
| Observation / alert | NOTICE-TILE-BLOWOUT at agronomy-field-weather.ts:156 | source-verified |
| Ledger / NAV settlement | Install/repair ledger posting | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

applyTileBlowout now emits NOTICE-TILE-BLOWOUT with the field/day in agronomy-field-weather.ts:156; stale CT-03 'no blowout notice' is resolved. source-verified.

## Findings touching this stage

- **CT-03 [Low, RESOLVED]** — Blowout now produces a dated notice

## Now-fixed items recorded here

- **CT-03 [RESOLVED]** — Blowout now produces a dated notice

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
