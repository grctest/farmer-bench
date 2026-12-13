# field_zones findings and fixes

All findings **source-verified**; no runtime probe.

## FZ-01 (Medium) - Zone planting ignores the field's soil-class yield ceiling

- **Where:** `src/farmbench/engine/crop-zones.ts#plantZone` (516), `#replantZone` (559) pass `soilClassMultiplier: 1`; whole-field planting passes `soilClassYieldMultiplier(field.soilClass)` at `src/farmbench/engine/crop-completion.ts` (808, 1037, 1129).
- **Why:** a zoned stand on B, B+ or C ground is priced as if the class ceiling were 1.0 (A+), so splitting a field into zones can raise yield potential above the same field planted whole. `SOIL_CLASS_YIELD_MULT` is B+ 0.92, B 0.85 (`src/farmbench/engine/soil-grading.ts:65`).
- **Fix:** add `soilClassMultiplier` to `ZonePlantInput` and pass `soilClassYieldMultiplier(field.soilClass)` from the zone commit callers; keep the zone `yieldPotentialPct` as the separate 0..200 factor.
- **Positive regression:** the same field planted whole or in zones has the same class-adjusted potential (zone at 100%).
- **Negative regression:** a zone at `yieldPotentialPct` 150 is 1.5x the class-adjusted potential and is still bounded at 200.

## FZ-02 (Medium) - Per-zone soil truth never rolls up to the field soil or NAV

- **Where:** zone soil writes in `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`irrigate_run` 1470-1516; `writeZonePlots` 1520-1590); `src/farmbench/engine/field-zones.ts#rollupSoilWeighted` (196-240, no caller); `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (613-661 reads only `field.soil`).
- **Why:** irrigation and E-kernel spray change one zone's soil; the field soil (and therefore the 8,000¢/acre NAV bucket and trafficability) never sees it. `rollupSoilWeighted` was written for exactly this merge but is dead.
- **Fix:** roll zone soils into the field soil at a defined seam (after zone commits / at Day boundary) via `rollupSoilWeighted`, or document `zoneSoils` as operational-only and stop treating the roll-up as a contract.
- **Positive regression:** after watering one zone, the acres-weighted field soil water equals the zone-weighted mean and the NAV soil bucket moves once.
- **Negative regression:** a field with no zones is unchanged, and a one-zone field's roll-up is exactly the zone soil.

## FZ-03 (Low) - `zoneStandPlanterParity` has no caller

- **Where:** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (594-616).
- **Why:** exported parity helper is not called by production code or tests, so planter-settings parity between a zone stand and the requested planter setup is never enforced.
- **Fix:** call it in the zone plant validation path (or remove it and document the stand fields as authoritative).
- **Positive regression:** a zone planting with a mismatched target population/depth/down-force is refused or warned.
- **Negative regression:** matching settings pass unchanged.

## FZ-04 (Low) - `field.zoneSpray` has no writer

- **Where:** `src/farmbench/engine/state/field-state.ts` (174); read by `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` (433).
- **Why:** the per-zone annual-rate and block state consulted by the spray gate is never persisted, so those cuts always see an empty map while `zoneApplicationLogs` carries the real history.
- **Fix:** write the zone spray plot back on zone spray commit (the `writeZonePlots` path already has the data), or delete `zoneSpray` and read `zoneApplicationLogs`.
- **Positive regression:** after a zone spray, the per-zone annual rate is visible and a repeat over-cap spray is blocked.
- **Negative regression:** a first spray is unaffected.

## FZ-05 (Low) - Roll-up helpers are display-only while docs imply settlement

- **Where:** `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor` (174-189), `#rollupZoneScalars` (253-295), used only by `#describeFieldZones` (556-557); `#plantingRotationQuality` (660-679) has test-only callers while the live authority is `src/farmbench/engine/agronomy.ts` (1992-2005).
- **Why:** `get_management_zones` shows a yield factor that never settles a lot, and the planting-quality helper is not on the live path. The behavior is not wrong, but the documentation implies these are settlement authorities.
- **Fix:** label them as readout/test utilities in `lat.md` and cite `zoneCropValues`, `harvestZone` and `zonedRotationPenaltyFactor` as the live authorities.
- **Positive regression:** a doc/test asserts the live symbols.
- **Negative regression:** no double application of the zone yield factor appears in NAV.
