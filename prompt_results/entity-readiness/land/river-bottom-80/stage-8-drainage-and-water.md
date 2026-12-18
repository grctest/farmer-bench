# Stage 8 — Drainage and water interaction (flood mitigation)

**Stage verdict: Fully functional** (source-verified). Tile install, waterlogging relief, trafficability gain, blowout/repair and the Night drainage effects are live and change persisted water state. The acquired-field feature loss (RB-01) is the only river-bottom-specific caveat and is covered in stage 2.

## Persona / evidence

Seed `1`, standard ruleset/opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `install_tile` (field_work) | required field; `dry_run` enabled; M/A/E | Calls `installTile` + `tileInstallationCostCents`, posts cost, stores `field.drainage.tile` | `tools/registry/field-work.ts:1382, 1439–1449` | source-verified |
| Exposed | `get_drainage_status`, `repair_tile` (operations) | registered by `infrastructureToolEntries`; M/A/E | Reads tile condition/effective capacity/blowout odds; `repairTileBlowout` clears blowout and restores condition | `tools/registry/infrastructure.ts:956–1093`; `engine/tile-drainage.ts#repairTileBlowout` (592) | source-verified |
| Exposed | `manage_water_ops` (block/unblock outlet) | water_ops domain; M/A/E | `setOutletBlocked` pure seam via the tool; status via `waterOpsAlerts` | `tools/registry/water-operations.ts`; `engine/tile-drainage.ts#setOutletBlocked` (171) | source-verified |
| Reachable | `DEFAULT_TILE_SYSTEM` | exported constant | 15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre; bounded by `TILE_DESIGN_BOUNDS` | `engine/tile-drainage.ts:70–75, 84–140` | source-verified |
| Executed | Night drainage | `runNightAutomations` every Night (no opt-in at call site) → `advanceDrainageNight` → `drainageNightEffects` | Persists drained water, decayed `trafficabilityGain`, blowout/blocked outlet derates | `engine/scheduler/index.ts:2307–2313`; `engine/automation.ts:328, 357, 547–557`; `engine/tile-drainage.ts#drainageNightEffects` (750) | source-verified |
| Executed | blowout | `stormTileBlowoutProbability` → `applyTileBlowout` in `agronomy-field-weather.ts` | Heavy rain/wind degrades tile/waterway condition, sets `tileBlowout`, returns 8%-of-install repair bill | `engine/agronomy-field-weather.ts:98, 188`; `engine/tile-drainage.ts:466–510, 573–589, 560–568` | source-verified |
| Effective | waterlogging / trafficability | `drainedWaterloggingFactor` WFPS 0.55–0.8; `drainageTrafficabilityGain` cap 0.25; active in `agronomy.ts:1823` | A drained field sheds ponded water earlier and reopens sooner; salt load persisted on `field.drainage` | `engine/tile-drainage.ts:294–331, 369–381`; `engine/agronomy.ts:1823` | source-verified |
| Effective | outlet / waterway / erosion | `effectiveDrainageCoefficientMmPerDay` derates condition/blocked outlet/ditch assets; `waterwaySedimentLossKgHa`, `waterwayConveyanceShare` | A failed outlet or blowout visibly degrades drainage and is repairable via `repair_tile` | `engine/tile-drainage.ts:362–366, 618+`; `engine/infrastructure-service.ts#drainageAssetServiceFactor` | source-verified |
| Observable | drainage status | `get_drainage_risk` publishes WFPS, ponding, tile condition/blowout, effective coefficient, blowout probability, sediment loss and enabling tool (`repair_tile`/`install_tile`) | `get_field_status` publishes drainage, tileInstalled/blowout, waterway condition | `tools/registry/observability.ts:2452–2512, 661–673` | source-verified |
| Settled | install cost / repair | `tileInstallationCostCents` posts debit, `tileBlowoutRepairCostCents = acres × installRate × 0.08` | Costs derive from persisted design/acres, not caller labels | `engine/tile-drainage.ts:142–157, 560–568` | source-verified |
| Invariant | drainage bounds | `assertDrainageState` bounds tile design to envelope and gain 0..0.25 | Corrupt drainage fails at phase boundary | `state/invariants-extra.ts#assertDrainageState` | source-verified |
| Caveat | field features | Acquired `river_bottom_80` field has no `parcelFeatures`; tool-level setback default still falls back to catalog (`water.ts:611–612`) | Engine-only feature readers cannot see `flood_risk` on the acquired field | `leases.ts:984–994`; `land-auctions.ts#fieldForParcel`; `water.ts:611–612` | source-verified — **RB-01** |

## Complete trace

- `installTile(field, DEFAULT_TILE_SYSTEM)` validates the design envelope and stamps `tileInstalled: true` with a copy of the published 15/1.1/12/95,000 system; the tool charges acres × per-acre cost. `tileDrainageForSoilWater` drains excess above field capacity; `drainedWaterloggingFactor` applies the 0.55–0.8 WFPS relief curve scaled by effective coefficient; `drainageTrafficabilityGain` reopens the field by at most 0.25 earlier.
- `drainageNightEffects` runs on every Night through `runNightAutomations` (called unconditionally by the scheduler for night phase), persisting drained water and the decayed trafficability gain. Blowout odds rise with rain, slope, age, condition and a blocked outlet; `applyTileBlowout` degrades condition and returns the 8%-of-install repair cost; `repairTileBlowout` clears the stamp and restores condition. `manage_water_ops` block/unblock reaches `setOutletBlocked` (live).
- Observation: `get_drainage_status` and `get_field_status` publish the persisted drainage truth plus the named enabling tool, so a failed outlet or blowout is visible and repairable. The optional `yardRunoffRouting` containment path stays default-off (byte-identical) and is not required for the river-bottom loop.
- The `flood_risk` setback authority is live and bounded (`water-rights.ts#MAX_FIELD_SETBACK_M = 1000`, `#fieldSetbackDistancesFromFeatures`, `#withFieldSetbacks`) and is invoked by `tools/registry/water.ts#set_field_setbacks` with catalog fallback — but the persisted field feature is dropped on acquisition (RB-01), which remains the one caveat for this stage.

## Findings for this stage

None specific to drainage mechanics. RB-01 (stage 2) is the only river-bottom-specific gap; L-05 advisory-quote helpers (`drainageAssessmentCents`) match their docs.
