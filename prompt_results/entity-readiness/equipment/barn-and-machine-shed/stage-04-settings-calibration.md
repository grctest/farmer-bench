# Stage 4 - Settings and calibration

Verdict: **Fully functional** (source-verified).

## Claim under test

Structure settings are the stocking cap, lay-up configuration and storm/flood protection posture. The 40% storm cap and 15% flood exposure are enforced in the damage math and cannot be exceeded by a caller value; a lay-up action records which machines are inside; protection changes persisted exposure rather than only a notice; settings are observable; an unconfigured building does not silently earn protected status.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Storm cap | `MAX_STORM_STRUCTURE_DAMAGE_PCT` 40 applied as `min(40, severity*40)` (`infrastructure-assets.ts` 1330-1335, 1393-1398, 1492-1497) - a caller severity is clamped 0..1 | source-verified |
| Flood cap | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` 15 plus a bounded runoff band (`infrastructure-assets.ts` 1760-1775) | source-verified |
| Protection posture | `protectAssetsFromFlood` stamps `floodProtected`, through-day and year on each target; only paid, targeted assets are stamped | source-verified |
| Lay-up configuration | `lay_up_machine` stamps `laidUp`, year, through-year and `layUpStructureId` on the machine; `draw_machine_from_layup` clears them | source-verified |
| Stocking cap | `HousingState.capacityHead` bounded by the barn footprint and validated (`housing.ts` 320-330, 685); `validateHousingState` |
| Observability | `get_structure_status`, `get_machinery_status` (lay-up fields), storage/infrastructure status | source-verified |
| No free protected status | `floodProtected` is absent until the paid tool runs; `machineStormSheltered` requires an actual laid-up year and shed | source-verified |

## Notes

- Caller severity is weather-event-derived, not an agent argument; the cap holds even at severity 1.
- The protection stamp is dated, so it expires rather than lasting forever.
