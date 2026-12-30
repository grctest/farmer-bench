# Stage 3 — Best and worst operating conditions

**Status: partial (cooling physics live; weather-wear multipliers do not touch the tank).**
Evidence class: `source-verified`.

## Cooling physics

`dairyTankTick` (`src/farmbench/engine/dairy-operations.ts:594`) is called on
every phase tick from `advanceHerdForTick`
(`src/farmbench/engine/livestock-tick.ts:1544-1559`) with:

- `ambientC: runWx.tMaxC` from the live weather system
  (`weatherForRunDay`, `src/farmbench/engine/livestock.ts:427`);
- `coolerFailure = isEventActive(events,'cooler_failure',ticks) || !powerAvailable(state)`
  (`src/farmbench/engine/livestock.ts:422`);
- `coolerCapacityCPerTick: cooler.working ? cooler.capacityCPerTick : 0`
  (herd cooler × tank condition × thermostat calibration).

`nextTankTempC` (`dairy-operations.ts:134`):

- passive gain = `min(4, (ambient - current) * 0.12)` when a live weather
  signal is supplied and the cooler is not failed;
- failure adds `+3 °C/tick` and disables removal;
- removal = `coolerCapacityCPerTick` (default 1.5);
- result clamped to the ambient ceiling (so a hot day can push toward 20 °C).

So the "best" case (20 °C ambient, shaded air) still leaks 2.04 °C/tick; a
1.5 °C/tick default cooler cannot hold 3 °C and the agent must pay
`service_cooler` (capacity sized to ambient) and keep the thermostat calibrated.
The "worst" cases (ambient > 20 °C, cooler failure, power outage) all raise the
tank toward 9 °C and a full dump through the live tick. The tank has no lid or
sun-exposure inputs; those prompt details are not modeled.

`weatherWearMultiplier` (`src/farmbench/engine/machinery.ts:166`) implements
mud 2.5, frozen 1.6 and forced-traffic 1.5, and `COLD_WEAR_MULTIPLIER` (4) is
used by the Night wear pass for cold-season field work. **These apply to field
work orders, not to the bulk tank:** the tank is never a work-order machine,
has no installation/service weather path, and its ambient effect comes solely
from `nextTankTempC`. There is no forced-install service path for a specialist
asset. This is a documented non-application, not a wiring bug.

## Observation

`buildObservation` (`src/farmbench/engine/observe.ts:475-483`, `840-846`)
publishes `dairyTanks[].tankTempC` and per-herd `dumpShare`,
`coolerWorking`, `coolerCapacityCPerTick`, `tankTargetC`, `tankSafeMaxC`,
`tankFullDumpC` (`src/farmbench/engine/observe-views.ts:6460-6476`). The agent
can see temperature and headroom-to-thresholds before choosing a pickup interval.
Tank fill/headroom (litres used vs 2,000) is not published (F-TANK-06).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `dairyTankTick`, `nextTankTempC`, observation fields. |
| Reachable | Pass | Runs every tick for any dairy herd. |
| Executed | Pass | Called from live livestock system on all 4 phases. |
| Effective | Pass | Ambient and failure change persisted `herd.tankTempC`. |
| Observable | Partial | Temperature/thresholds yes; fill no. |
| Recoverable | Pass | `cool_tank` and `service_cooler` lower temperature and capacity; face the same thermostat multiplier. |
| Settled | Pass | Temperature is part of persisted herd state and invariant-checked (`invariants-livestock.ts:107-109`). |

## Findings

- **F-TANK-08 (Low):** `nextTankTempC` uses `Math.min(ambient, Math.max(3, ...))`
  with no lower bound, so a sub-zero winter ambient can store a negative
  `tankTempC`; `tankDumpShare` treats it as safe and there is no freeze
  consequence or notice.
