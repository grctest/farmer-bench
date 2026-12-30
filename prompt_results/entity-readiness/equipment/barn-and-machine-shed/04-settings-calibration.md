# 4. Settings and calibration.

## Scope

Structure-relevant settings are the stocking cap, the lay-up configuration and the storm/flood protection posture. Verify the 40% storm-damage cap and 15% flood exposure are enforced in the damage math and cannot be exceeded by a caller-supplied value, that a lay-up action records which machines are inside the shed, and that protection measures change the persisted exposure rather than only a notice.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Storm damage capped at 40% per event, caller cannot exceed | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`infrastructure-assets.ts:129`); `damagePct = round(min(40, clamp(severity,0,1) * 40))` in `applyStructureWeatherDamage` and `applyMachineStormDamage` | source-verified + in-process source evaluation | Passes; severity 5 gave `condition 30` and `stormDamagePct 40` |
| Flood exposure capped at 15% per event | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (`:133`); `damagePct = round(min(15, max(0,severity) * 15))` in `applyFloodAssetExposure` | source-verified + in-process source evaluation | Passes; severity 5 gave `condition 55`, `stormDamagePct 15` |
| Runoff bonus is bounded and separate | `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10`; `exposurePctFor` caps at 15 + 10 = 25 | source-verified | Passes (drainage runoff only) |
| Cold-store factor | `COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5`, `COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5` | source-verified | Passes; applies only to `structure.coldStore === true` |
| Lay-up records the structure | `lay_up_machine` writes `layUpStructureId: covered.shed.id`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay` | source-verified + in-process source evaluation | Passes; verified `layUpStructureId: 'machine_shed'` |
| Protection changes persisted exposure, not only a notice | `protectAssetsFromFlood` stamps `floodProtected`, `floodProtectedThroughDay`, `floodProtectedYearIndex`; `applyFloodAssetExposure` skips and then **clears** those stamps | source-verified + in-process source evaluation | Passes; protected flood left condition at 70 and cleared the flag |
| No silent protected status when unconfigured | A structure with no stamp is exposed by `floodProtectionActive` (requires `protectedFlag`, `throughDay`, `stampedYearIndex`) | source-verified | Passes |
| Settings observable | `get_structure_status` publishes `floodProtected`, `stormDamagePct`; `observation.infrastructure.structures` the same; `get_infrastructure_status` covers linked assets | source-verified | Passes |

## Notes and limits

- **Cumulative storm field is not capped at 40.** `accumulatedStormDamagePct` caps `stormDamagePct` at the total condition lost (`100 - condition`), not at 40. Two severity-1 storms take the opening barn 70 → 30 → 0 with `stormDamagePct` 80 (verified in-process). The 40% figure is a per-event cap; the prompt's "40% storm-damage cap" is per-event in source.
- `StorageObservation.status` (`observe-views-slices.ts:254-262`) labels a structure `failed` when `stormDamagePct >= 50` *or* `condition <= 0`, while the service authority `structureProvidesService` uses `condition <= STRUCTURE_FAILED_CONDITION_PCT` (20). The two can disagree for a structure with a large storm stamp and a partial repair (F-BMS-08, Low).
- The flood reading is per **event** (`lastFloodDamageEventId`), so a 12-tick flood event charges a structure at most once — the 15% budget is not per night by design.

## Status

- Evidence class: `source-verified` + in-process source evaluation
- Runtime probe: not performed
- Outcome: **functional**

