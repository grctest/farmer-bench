# Scheduling, drainage, power, and frost

Docs: `lat.md/land-water.md#Drainage`, `#Irrigation hazards and frost`, `#Water operations`, `#Farm utilities`; `lat.md/weather.md#Work windows`.
Source: `src/farmbench/engine/water-operations.ts`, `tile-drainage.ts`, `infrastructure-assets.ts`, `power-system.ts`, `variable-irrigation.ts`, `water-rights.ts`, `tools/registry/water-operations.ts`.

## Observed (source-verified)

### Irrigation scheduling

- `irrigate_field` is gated at order time by the shared feasibility/setback gate; `schedule_fertigation` books irrigation and fertilizer orders atomically and rolls both back if fertilizer booking fails.
- `setVariableIrrigation` (variable-irrigation.ts:136) stores bounded per-zone multipliers (0.5-1.5 per `resolveWaterCallerInput`), rejects duplicate zones and refuses malformed entries rather than applying a valid subset; `variableIrrigationFactor` scales effective water at settlement.
- Energy cost is depth x acres / efficiency at 1.8 kWh/ML and 12c/kWh; stage weights peak at 1.5 for corn flowering.

### Drainage and infrastructure

- `installTile` (tile-drainage.ts:161) and `dailyTileDrainageMm` (206) are live; `infrastructureBlocksField` (infrastructure-assets.ts:1247) blocks field work only for failed access/drainage assets (`ditch`, `culvert`, `lane`, `entrance`), while barns, storage, pumps and generators gate their own services (`lat.md/land-water.md#Drainage`).
- Failed wells/pumps refuse `irrigate_field`; failed fences/gates refuse pasture assignment; a failed generator disables backup power (`generatorInfrastructureFactor`). Pump-dependent orders are re-checked at Night and emit at most one blocked notice per field per day.
- Yard-runoff routing is dormant by default (`yardRunoffTowardDitch: false`, `contained: true`), so default hashes are unchanged.

### Power

`powerAvailable` (power-system.ts:233) is true with grid supply or an automatic-transfer generator holding fuel. Outages burn fuel nightly, pause automation through `pausedAutomationAssetsForState`, and publish an exhaustion notice when the reserve empties.

### Frost, winterisation, burst

- `frostPlantingGate` (water-rights.ts:1245) requires an explicit override for tender crops; `frostProtectionOutcome` (1351) caps a protection pass (max survival 0.85 for 18,000c).
- `winterisationStatus` (985) marks a system overdue past day 280; `burstPipeOutcome` (1016) charges 65,000c on a cold snap and disables irrigation for 21 days until `repair_burst_pipe`.
- `armFrostProtection` books the Evening arm and `advanceWaterOpsNight` (water-operations.ts:435) resolves it against actual temperature, never overwriting a stronger prior guard (`frostGuardActiveOn`).

## Verdict

**Guarded**: physical capacity, failed-asset gating, dormant-by-default runoff, and priced frost/burst outcomes all derive from persisted state.
