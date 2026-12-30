# 06 — Quality of service and enabling-tool gates

**Stage verdict: Partially functional.** The drainage effect is gated on a real apply/install rather than a label, and storm/outlet/repair follow-ups are live. However, the contractor install omits the derived drainage geometry and install year (F-04), and tiling has no trafficability gate (only frozen ground), so a saturated field can be tiled on the same soil the `till` service refuses.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Drainage benefit not merely a paid booking | Immediate path installs tile before any ledger write; booking settlement defers/forfeits when `contractorTileInstallEffect` returns null, so no charge without a tile effect | source-verified |
| Caller cannot declare field drained | No caller drainage/tile flag is read; only `field.drainage.tileInstalled` persisted state gates the second hire | source-verified |
| Already-tiled refusal | Immediate: `VALIDATION_ERROR` "field is already tiled"; settlement: defers then forfeits; no double-post | source-verified |
| Frozen-ground refusal | `field.soil.temperatureC <= 0` rejected in immediate path and returns null in `contractorTileInstallEffect` (settlement defers) | source-verified |
| Trafficability gate | **Absent for tiling.** `isTrafficable` check applies only to `service === 'till'`; `contractorTileInstallEffect` does not call it | source-verified |
| Real `till` operation through `applyFieldOperationCompletion` | Not for tiling; `installTile` is the durable writer. `till`/booked till does use `applyFieldOperationCompletion` | source-verified |
| Storm blowout is a real follow-up | Night agronomy pass (`settleFieldWeatherAndSoil`) rolls `stormTileBlowoutProbability` on the `weather` RNG stream when rain ≥ 25 mm or wind ≥ 15 m/s; `applyTileBlowout` sets `tileBlowout`, reduces tile condition ×0.6 and waterway condition ×0.7, emits `TILE_BLOWOUT` notice and queues a `repair_tile` work order | source-verified |
| Blowout once per field per crop year | `tileBlowoutCooldownActive` / `stampTileBlowoutSeason` (lastBlowoutYearIndex) | source-verified |
| Repair restores drainage | `repair_tile` tool and `repairTileBlowout` clear `tileBlowout`, set condition ≥ 0.9 and waterway ≥ 0.9; work order completion calls it | source-verified |
| Outlet maintenance is real | `manage_water_ops action:outlet block|unblock` → `setOutletBlocked`; `effectiveDrainageCoefficientMmPerDay` applies 0.25× when blocked and `controlled` retention factor; status/alerts disclose it; `install_tile`-style tile check refuses outlet work without tile | source-verified |
| `till_field`-style enabling expectations | No `till_field` tool exists in this tree; enabling surfaces are `install_tile`/`hire_contractor`, `get_drainage_status`, `repair_tile`, `manage_water_ops` | source-verified |
| Enabling tool hints valid | `contractorServiceEnablingTool('tiling') = 'hire_contractor'`; work-window/alerts reference `install_tile`/`repair_tile`, all registered | source-verified |
| Asset wear/fuel gating | None for contractor work: no owned machine bound; no fuel/wear posted (`fuelCents: 0`, `wearHours: 0`) | source-verified |

## End-to-end trace

- **Tool/action + schema:** `hire_contractor { service: 'tiling', fieldId }`; `install_tile`; `repair_tile`; `manage_water_ops { action: 'outlet', fieldId, mode?: 'free'|'controlled', block?: boolean }`; `get_drainage_status`.
- **Registration/availability:** phase `M/A/E` for mutation tools; `repair_tile` and `install_tile` use their domain registries; `get_drainage_status` read-only.
- **Handler:** `hireContractorToolEntry.invoke` → `contractorTileInstallEffect`; `infrastructureToolEntries` `repair_tile`; `waterOpsToolEntries` outlet action.
- **Engine mutation:** `installTile` writes tile; `applyTileBlowout` at Night; `repairTileBlowout`; `setOutletBlocked`; `effectiveDrainageCoefficientMmPerDay` feeds `tileDrainageForSoilWater` and `drainageTrafficabilityGain`.
- **Scheduler/Night caller:** `settleDueContractorBookings` (Night); `settleFieldWeatherAndSoil` (agronomy tick, Night blowout gate); `advanceInfrastructureNight`; `advanceWaterOpsNight`.
- **Persisted state and invariants:** `fields[].drainage` fields; `assertDrainageState` validates fractions, design bounds, condition/gain bands, non-negative ponding; `repair_tile` work-order `effectData.kind = 'repair_tile'` validated in `invariants-foundation`.
- **Observation/alert:** field observation exposes `tileInstalled`, `tileBlowout`, `tileBlowoutDetail`, `outletBlocked`, `outletControl`; alerts emit `drainage:blowout:<field>` with `repair_tile`; `DRAINAGE_NIGHT` notice once per field-night; `TILE_BLOWOUT` notice.
- **Ledger/NAV:** repair/outlet costs post through their own tools; blowout itself has no direct cash posting (repair cost is charged on `repair_tile`).
- **Exact symbols:** `contractorTileInstallEffect`, `installTile`, `derivedDrainageGeometry`, `stormTileBlowoutProbability`, `tileBlowoutProbability`, `blowoutProbabilityForField`, `applyTileBlowout`, `repairTileBlowout`, `tileBlowoutCooldownActive`, `stampTileBlowoutSeason`, `setOutletBlocked`, `effectiveDrainageCoefficientMmPerDay`, `drainageTrafficabilityGain`, `tileReopensField`, `tileDrainageForSoilWater`.

## Gaps in this stage

- **F-04 (Medium):** no derived wet-spot/waterway geometry and no `installYearIndex` on contractor installs. With starting fields carrying no drainage record, wet-spot ponding is permanently 0 for contractor-installed tile and the blowout age penalty is absent.
- **F-12 (Low):** no trafficability check for tiling; the `till` service refuses saturated ground but tiling does not.
