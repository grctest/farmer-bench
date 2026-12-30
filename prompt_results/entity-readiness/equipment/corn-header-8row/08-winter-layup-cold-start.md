# 08 — Winter, cold and storm exposure

## Scope

Off-season storage in a machine shed; storm/flood/freeze damage when exposed;
`applyStructureWeatherDamage` and `protectAssetsFromFlood` reach stored
implements through live callers; uncovered winter lay-down produces real
condition loss; a covered maintained header emerges serviceable; storm is
observable with a recovery path.

## Evidence matrix

| Gate | Tool / action | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Lay-up tool exposed | `lay_up_machine` | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, registered in `machinery.ts#machineryToolEntries` | source-verified | Pass — provider-visible, explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes, posts one 8,500¢ line |
| Covered lay-up persists | `lay_up_machine` | handler stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex` | source-verified | Pass — shed must be intact and have floor space |
| Automatic night lay-up | Night pass | `machinery-system.ts#applyMachineLayUp` (freezing season, covered shed) | source-verified | Pass — uses the same covered-shed helper |
| Cold exposure for tankless header | Night pass | `machinery-system.ts#applyMachineColdExposure`; `machineColdExposureLossPct`; `sprayerWaterFreezeRisk` | source-verified; committed-artifact F-08b | Pass — a winter exposure-eligible header without a stored lay-up loses condition on freezing nights; laid-up header takes none |
| Cold-start risk alert | `buildObservation` | `observe-alerts.ts` `machine:cold_start:<id>` (≥ 25%) enabling `refuel` | source-verified | Pass |
| Storm damage to uncovered header | events | `applyMachineStormDamage` (machinery path) called from `src/farmbench/engine/events.ts` | source-verified; committed-artifact F-08a | Pass — condition and resale fall, `MACHINE_STORM_DAMAGE` notice names `repair_machine` |
| Storm helper named by prompt | infrastructure | `applyStructureWeatherDamage` covers structures and infra assets only | source-verified | **Finding CH-07 (Low)** — prompt names the structure helper; the live machine path is `applyMachineStormDamage` |
| Flood protection | `protect_flood_assets` | `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood`, registered in `registry/infrastructure.ts` | source-verified | Pass — marks machines/structures/assets flood-safe for a bounded window |
| Flood exposure consumes protection | Night pass | `applyFloodAssetExposure` from events Night block | source-verified | Pass |
| Covered shed actually protects | lay-up helper | `machineStormSheltered` / `layUpCoverActive` require shed condition > failure threshold | source-verified | Pass — a failed shed re-exposes the header |

## Trace

`lay_up_machine` requires an intact `machine_shed` with floor space and posts
8,500¢; the machine is stamped `laidUp` for the crop year. On freezing nights,
`applyMachineColdExposure` skips any header covered by an active lay-up and its
standing shed, and charges `machineColdExposureLossPct` (scaled by temperature
and cold-start risk) to an exposed header, with a `MACHINE_COLD_EXPOSURE` notice.
Storm events in `events.ts` call `applyMachineStormDamage`, which skips
sheltered headers and applies a bounded condition/resale loss with a
`MACHINE_STORM_DAMAGE` notice. Flood protection is via `protect_flood_assets`
→ `protectAssetsFromFlood`; night flood exposure consumes the stamp. The
header is recoverable through `repair_machine` or `schedule_maintenance`.

## Defects

- **CH-07 (Low)** — the prompt cites `applyStructureWeatherDamage` for
  implements, but only `applyMachineStormDamage` handles machines (documentation
  mismatch, not an engine gap).

## Runtime status

Not re-probed.
