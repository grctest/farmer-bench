# Stage 2 - Tank warming

Lens: does ambient heat actually drive the persisted bulk-tank temperature?

## What works (source-verified)

- `src/farmbench/engine/dairy-operations.ts#dairyTankTick` runs on every
  livestock tick (four phases a day) and writes `tankTempC` back on every dairy
  herd (`src/farmbench/engine/livestock-tick.ts` lines 1544-1554, 1801-1813).
- `src/farmbench/engine/dairy-operations.ts#nextTankTempC` (lines 207-248)
  models passive conduction toward ambient, active cooler removal toward the
  3 C target, a faulted cooler (+3 C/tick, no removal), and a ceiling on
  passive gain (4 C/tick). A capacity at or above the passive gain holds the
  target exactly.
- Ambient is wired from live weather: `ambientC: runWx.tMaxC` at
  `livestock-tick.ts` line 1550, where `runWx` is the regime-aware
  `weatherForRunDay` (`src/farmbench/engine/livestock.ts` lines 426-431).
- The cooler is the bound tank's condition and thermostat calibration applied
  to the herd seam
  (`src/farmbench/engine/dairy-operations.ts#coolerForHerdWithTank`,
  `#bulkTankCoolerCapacityCPerTick`, `#servicedCoolerCapacityCPerTick`), so
  servicing and calibration move real capacity.

## Gaps for an agent

- **The day's tMax is reused as ambient at every phase**, including Night when
  the tank is cooling (`livestock-tick.ts` line 1550). There is no diurnal
  curve anywhere on this path.
- **Heat-dome uplift never reaches the tank.** `weatherForRunDay` adds the
  active heat dome's `tMaxUpliftC` only when `events` and `tick` are supplied
  (`src/farmbench/engine/weather.ts` lines 2098-2121); the agronomy tick passes
  them (`agronomy.ts` lines 1267-1274) but the livestock tick and
  `get_dairy_status` do not (`livestock.ts` lines 426-431;
  `animal-care.ts` lines 1955-1960). The hottest event in the game is
  understated exactly where the tank is priced.
- **Cold ambient pins the tank below target.** `nextTankTempC` clamps the
  result to `min(ambient, ...)` (lines 243-246), so a 0 C winter day drives the
  tank to 0 C even with a working cooler, and no milk-freezing consequence
  exists. The floor should be the target when the cooler is working.
- Tank-capacity overflow is silently discarded in the clamp
  (`livestock-tick.ts` lines 582-590) - see the capacity finding in stage 6.

## Verdict

**Functional**: ambient heat really warms the tank across the day, but the
heat signal is a flat daily maximum and omits the heat-dome uplift.
