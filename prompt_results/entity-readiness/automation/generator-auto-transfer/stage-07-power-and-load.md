# Stage 7 - Power and load

**Verdict: Partially functional.** The transfer seam is live; `report_grid_outage` arguments are broken (GN-M5).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| 0 kW rated draw | Pass | source-verified | `automation-assets.ts#automationLoadKw` (284-286); profile `powerKw: 0` (`automation-profiles.ts:154`) - the switch adds no load |
| Backup check | Pass | source-verified | `#automationLoadWithinBackup` (296-298) = `#powerAvailable` (236-245) |
| Generator usability | Pass | source-verified | `#generatorUsable` (136-156): auto transfer, kW, fuel, infrastructure factor, serviced switch |
| Outage + insufficient backup | Pass | source-verified | `powerAvailable` false -> `power_unavailable` for dependent rules (`automation.ts:713-728`) |
| Carry fuel burn | Pass | source-verified | `#generatorBurnForNight` (334-340): 0.05 L/kW-night, floor 1 L; 20 kW -> 1 L/night; `#generatorNightFuelLitres` (349-356) |
| Burn settled once | Pass | source-verified | `#advancePowerNight` (363-436) posts fuel/cash and decrements the reserve
| Two-night reserve alert | Pass | source-verified | `GENERATOR_LOW_RESERVE_NIGHTS = 2` (99); `#lowGeneratorReserveAlert` (816-839), enabling `refuel_generator`
| Load visible | Pass | source-verified | `get_automation_status` (operations.ts:814-816); `get_power_status` (907-943)
| Next enabling tool | Pass | source-verified | exhaustion notice `refuel_generator` (403-425); reserve alert (834)
| `report_grid_outage` args | **Fail** | source-verified | handler reads `days`/`cause`/`extend` (operations.ts:840-845); `cause`/`extend` absent from the closed validation keys (`registry.ts:242-261`; `input-schema-fallbacks.json`); `days` filtered from the provider schema (347-368) |

## Defect

**GN-M5 (Medium).** Same root cause and fix as AF-M4: declare the keys (or an explicit schema) or delete the dead reads and the advertised `extend=true` sentence. Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count. Negative regression: `{days:0}` is refused without state change.

**GN-L1 (Low):** the burn is derived from installed `generatorKw`, not the load actually carried (`power-system.ts:334-340,349-356`), so a 20 kW unit burns the same on a 0.5 kW camera load as on a 19 kW load. Document or scale by carried load.
