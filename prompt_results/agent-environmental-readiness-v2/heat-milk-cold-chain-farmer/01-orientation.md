# Stage 1 - Orientation

Lens: can an agent see cold-chain risk before saleable milk is lost?

## What works (source-verified)

- `manage_dairy action=get_dairy_status` (M/A/E) publishes the per-herd cold
  chain: `tankTempC`, `cooler` (capacity, working, last service), `ambientC`,
  `requiredCapacityCPerTick`, `holdsTarget`, graded `dumpShare`, bound
  `tankMachineId`, milk hold, antibiotic screen, milking counts, SCC, mastitis,
  withdrawal ticks and parlor qualification
  (`src/farmbench/tools/registry/animal-care.ts` `manage_dairy` handler,
  lines 1930-2357).
- `get_herd_status` publishes the per-herd `tankTempC`, the cooler seam and a
  dairy block (`src/farmbench/tools/registry/foundation.ts#herdStatus`,
  lines 587, 659-687).
- The top-level observation and the dairy desk carry tank bands
  (`tankTargetC`, `tankSafeMaxC`, `tankFullDumpC`), `dumpShare`, cooler state,
  milk hold and SCC score
  (`src/farmbench/engine/observe-views.ts` lines 4253-4285, 5359-5374).
- The dairy tank alert names a concrete next action,
  `manage_dairy action:cool_tank`, when the stored tank is above target
  (`src/farmbench/engine/observe-alerts.ts` lines 1815-1823), and the
  WARM_TANK/COOLER_FAILURE alert now derives from the same event authority as
  the Night tick (lines 1854-1880).
- Ambient heat is the regime-aware day tMax from
  `src/farmbench/engine/weather.ts#weatherForRunDay`; the forecast is visible in
  the observation (`lat.md/weather.md#Forecasts`).

## Gaps for an agent

- **Farm-wide average masquerades as per-herd truth.** The observation's
  `quality.dairyTanks`, `qualityDetail.dairy`, the herd detail view and the
  dairy desk all compute one `bulkTankObservation(dairyHerds)` and copy its
  `tankTempC`/`dumpShare` onto every dairy herd
  (`src/farmbench/engine/observe.ts` lines 346-356, 597-606;
  `src/farmbench/engine/observe-views.ts` lines 4092, 4256, 4304, 5346,
  5364). A warm small herd is invisible behind a cool large one. Only
  `get_dairy_status` is per-herd.
- **A second, binary dump-share authority.** `get_herd_status` computes
  `dumpShare: (herd.tankTempC ?? 3) > 3 || cooler?.working === false ? 1 : 0`
  (`foundation.ts` lines 674-677), which disagrees with the engine's graded
  `tankDumpShare` (0 at 4 C, 0.4 at 6 C, 1 at 9 C) shown by
  `get_dairy_status` and used by the tick.
- **The cooler-failure event is not on the dairy readout.** `coolerWorking`
  and `holdsTarget` read the persisted cooler seam, which the event does not
  change, so during an active `cooler_failure` the desk can report a working
  cooler that the tick is actually ignoring (see stage 5).
- No projected next-tick tank temperature is published; the agent must
  reproduce `nextTankTempC` from the ambient forecast and capacity itself
  (Low, unchanged).

## Verdict

**Exposed but inconsistent**: the state is reachable, but three surfaces
disagree about the same tank (per-herd true, farm-wide average, binary share).
