# Stage 8 — Drainage and water interaction (`dads_place_240`)

**Claim audited**: `installTile`/`DEFAULT_TILE_SYSTEM` (15 m / 1.1 m / 12 mm/day / 95,000¢/ac), `tileDrainageForSoilWater`, `drainedWaterloggingFactor` (WFPS 0.55–0.8), `drainageTrafficabilityGain` (cap 0.25), blowout/repair (8% of install), `drainageNightEffects` persist and are visible/repairable.

**Stage verdict**: **Fully functional** (technical), with the affordability caveat of F-01.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Default system | `tile-drainage.ts#DEFAULT_TILE_SYSTEM` = `{spacingM:15, depthM:1.1, drainageCoefficientMmPerDay:12, installCostCentsPerAcre:95000}` | source-verified | Pass |
| Install tool posts cash | `field-work.ts` order (install_tile at line 1382): `installTile(...)` + `tileInstallationCostCents` cash debit/structures debit, rejects frozen ground and double-install | source-verified | Pass |
| Waterlogging / trafficability | `tile-drainage.ts#tileDrainageForSoilWater`, `#drainedWaterloggingFactor`, `#drainageTrafficabilityGain` (asserted 0..0.25 by `assertDrainageState`) | source-verified | Pass |
| Blowout / repair | `#tileBlowoutProbability`, `#tileBlowoutRepairCostCents` (8% of installed cost), `#applyTileBlowout`, `#repairTileBlowout`; callers in `agronomy-field-weather.ts`, `crop-interventions.ts`, `infrastructure.ts#repair_tile` | source-verified | Pass |
| Night effects | `automation.ts#advanceDrainageNight` calls `drainageNightEffects`; decayed drainage + pond depth persisted; optional `runoffForField` authority | source-verified | Pass |
| Blocked outlet / repair path | `water-operations.ts#manage_water_ops` block/unblock → `setOutletBlocked`; `get_drainage_risk` publishes `outletBlocked`, `tileBlowout`, repair enabling tool | source-verified | Pass |

## Full trace

- **Public tools / actions**: `install_tile` (field_work), `get_drainage_status`, `repair_tile` (infrastructure), `manage_water_ops` (water_operations block/unblock), `get_drainage_risk`, `get_field_status`.
- **Registration / availability**: each registered once, non-placeholder, M/A/E for mutations and `*` for reads.
- **Handler → engine**: `installTile` writes `FieldState.drainage`; `tileInstallationCostCents(acres, system)` = 95,000 × acres; `postLedgerEntry` posts `structures` debit/`cash` credit. `repairTileBlowout` clears blowout/outlet flags and restores condition ≥0.9.
- **Scheduler / Night**: `automation.ts#advanceDrainageNight` runs `drainageNightEffects` for every tiled field, accumulating annual maintenance and routing optional yard runoff; `agronomy-field-weather.ts` rolls storm blowouts from `stormTileBlowoutProbability`.
- **Persisted state / invariants**: `assertDrainageState` bounds tile design envelope and trafficability gain 0..0.25.
- **Observation / alerts**: `get_drainage_status` and `get_drainage_risk` publish WFPS/ponding/tile condition/blowout probability and name `install_tile`/`repair_tile` as enabling tools; Night failure notices carry the same ids.
- **Ledger / NAV**: install and repair costs post once to ledger; the drainage seam contributes to field condition and soil-write-down buckets but no separate NAV asset is minted.
- **Evidence class**: source-verified.

## Notes

- For `dads_place_240` at 240 acres, tile install = **22,800,000¢** ($228,000), roughly 2.3× opening cash — the mechanic is live but unaffordable from the standard opening without the credit path (F-01). This is an economic observation, not a code defect.
- `yardRunoffRouting` stays dormant on the standard Night path (`contained: true`) and only routes via the opt-in automation containment input; docs match source.
