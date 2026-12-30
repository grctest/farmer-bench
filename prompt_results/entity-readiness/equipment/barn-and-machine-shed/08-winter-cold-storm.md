# 8. Winter, cold and storm exposure.

## Scope

Winter is the defining test of a machine shed, and storms/floods the defining test of a barn. Verify a storm raises `stormDamagePct` up to the 40% cap and a flood applies the 15% exposure through live callers, that `protectAssetsFromFlood` is a reachable mitigation, and that covered winter lay-up reduces machine condition loss compared with outside storage.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Storm raises `stormDamagePct` up to the 40% cap | `applyStructureWeatherDamage` → `accumulatedStormDamagePct` (capped at condition lost) | source-verified + in-process source evaluation | Passes; 40 at severity 1 |
| Flood applies the 15% exposure | `applyFloodAssetExposure` when a flood event is active and a flood incident is open (Night only) | source-verified + in-process source evaluation | Passes; 15 at severity 1 |
| Protection is reachable | `protect_flood_assets` (`operations`, `M/A/E`) | source-verified | Passes; free during a flood window, 25 000c otherwise; protection cleared by the first exposure night |
| Covered lay-up reduces loss vs outside | `applyMachineColdExposure` (`machinery-system.ts:2721`) skips `layUpCoverActive` machines; `layUpProtectionActive` honours `layUpYearIndex` / `layUpThroughYearIndex` | source-verified | Passes |
| Cold authority shared | `COLD_START_UPSET_PCT = 0.25` (`machinery.ts:1660`), `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:154`), consumed by `coldStartFailureRisk` and the cold-soak wear in `machinery-system.ts:472` | source-verified | Passes |
| Outside machines are exposed | `applyMachineStormDamage` damages unlaid machines; `applyMachineColdExposure` uses a freezing-season weather draw | source-verified | Passes |
| Recovery path observable before loss | `STRUCTURE_STORM_DAMAGE → repair_structure`, `FLOOD_ASSET_DAMAGE → protect_flood_assets`; infra watch `enablingTool` | source-verified + committed-artifact (BMS-10) | Passes |
| Night lay-up needs an intact shed | `coveredShedForNightLayUp` (`machinery-system.ts:2584`) requires `condition > 20` and free floor area, else `NO_COVERED_SHED` notice | source-verified | Passes; but the occupancy test ignores the year (F-BMS-03) |
| Winter auto lay-up in the standard ruleset | `applyMachineLayUp` runs in freezing season via `createMachinerySystem`; the explicit `lay_up_machine` tool sets `laidUp` directly and clears `layUpRequested` | source-verified | Passes |

## Repeatability defect (F-BMS-03)

`coveredShedForLayUp` (tool) and `coveredShedForNightLayUp` (Night) count `machine.laidUp === true && machine.layUpStructureId === shed.id` **without checking the lay-up year**. In year 0 a laid-up machine correctly occupies a slot and is covered through `layUpThroughYearIndex = 1`. In year 2:

- `layUpProtectionActive` returns `false` (cover expired),
- the expired machine still counts as occupying the shed,
- the Night pass finds `coveredShedForNightLayUp === null` and emits `NO_COVERED_SHED`,
- the machine takes cold-soak loss while blocking its own re-cover.

The only recovery is an explicit `draw_machine_from_layup` / `unlay_machine` (the notice does not name that enabling tool).

Second, the persisted `laidUp` flag is never auto-cleared at the year boundary anywhere in the engine (grep over `src/farmbench` shows writes only in the lay-up tools and the Night pass).

## Status

- Evidence class: `source-verified` + in-process source evaluation + committed-artifact
- Runtime probe: not performed
- Outcome: **partially functional** (exposure and protection correct; year-boundary occupancy defect)

