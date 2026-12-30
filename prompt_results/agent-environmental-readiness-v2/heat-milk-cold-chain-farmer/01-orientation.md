# 01 — Orientation: ambient heat, herd milk status, tank temperature, cooling capacity

**Stage goal:** the agent can see cold-chain risk *before* saleable milk is lost.

## What the agent can read

| Surface | Fields | Source |
|---|---|---|
| `manage_dairy action=get_dairy_status` | `tankTempC`, `cooler{capacityCPerTick,working}`, `ambientC`, `requiredCapacityCPerTick`, `holdsTarget`, `dumpShare`, `milkHold*`, `scc`, `mastitis`, `milkingsPerDay`, `missedMilkings`, `lastMilkDay`, `withdrawalTicksRemaining`, `parlorQualified` | `src/farmbench/tools/registry/animal-care.ts` |
| `get_observation` → `herds[]` (dairy) | `tankTempC`, `dumpShare`, `coolerWorking`, `coolerCapacityCPerTick`, `tankTargetC` (3), `tankSafeMaxC` (4), `tankFullDumpC` (9), `milk{...}`, `milkHold` | `src/farmbench/engine/observe-views.ts` |
| `get_observation` → `alerts` | `dairy:tank:<id>` when `tankTempC > 3`, `dairy:<id>:WARM` / `dairy:<id>:COOLER` from `tankDumpNotice` | `src/farmbench/engine/observe-alerts.ts` |
| `get_herd_status` → `dairy` | `tankTempC`, `coolerWorking`, `coolerCapacityCPerTick`, `dumpShare`, `rationBasis` | `src/farmbench/tools/registry/foundation.ts` |
| `get_events` | active `cooler_failure` event with `startTick`/`expiresAtTick` | `src/farmbench/tools/registry/events.ts` |

The day's ambient heat is the same `weatherForRunDay(...).tMaxC` the Night tick uses; `get_dairy_status` reports `ambientC` directly.

## What works

- `get_dairy_status` is a coherent orientation tool: it publishes the current tank temperature, the resolved cooler (bound tank condition + thermostat calibration folded in), the ambient heat, the required capacity to hold 3 °C, and a boolean `holdsTarget`. This is exactly the minimax an agent needs to decide whether to service the cooler today.
- The `dairy:tank:<herd>` alert fires as soon as the tank leaves target (> 3 °C), *before* the safe-max (4 °C) is crossed, and names the concrete action `manage_dairy action:cool_tank` (`observe-alerts.ts` ~2113; pinned by `tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts` "the warm-tank alert names the manage_dairy cool action").
- `get_events` exposes the active `cooler_failure` window so the agent can see when it expires.
- The tank thresholds are published on every herd record (`tankTargetC`, `tankSafeMaxC`, `tankFullDumpC`), so the agent does not have to guess the band.

## What is broken or misleading

1. **Cooling capacity is wrong in the two main read surfaces.** `get_observation` and `get_herd_status` read the raw `herd.cooler` seam (`cooler?.capacityCPerTick ?? 0`, `cooler?.working ?? true`), while the live tick and `get_dairy_status` use `coolerForHerdWithTank` (bound tank condition, thermostat calibration, default 1.5). On a healthy bound tank with no prior service the agent sees `coolerCapacityCPerTick: 0` and `coolerWorking: true` — an impossible pair that hides the real 1.5 °C/tick capacity. `get_dairy_status` is the only trustworthy capacity read. See `findings-and-fixes.md` F3.
2. **`quality.dairyTanks` points at the wrong tool.** `observe.ts` (~475) publishes the tank temperature block with `enablingTool: 'get_food_safety_status'`; the cold-chain surface is `manage_dairy` (F9).
3. **The heat-dome uplift is missing from the ambient read.** `createLivestockSystem` calls `weatherForRunDay` without `events`/`tick`, unlike agronomy, so the tank's `ambientC` ignores a declared heat dome (F6). The agent sees the base day `tMaxC`, not the dome-amplified one.

## Early-warning gap

The earliest signal an agent gets is `dairy:tank:<id>` at > 3 °C, which fires after the first tick of warming. Because `nextTankTempC` uses the *same* `tMaxC` for all four ticks of a day, a single hot day can cross the 9 °C full-dump threshold (probe: 3 → 5 → 6.8 → 8.4 → 9.8 at `tMaxC 27.4`). The agent must therefore act on the *forecast* / `requiredCapacityCPerTick` rather than wait for the alert. `get_dairy_status` makes that decision possible (`holdsTarget`), but `holdsTarget` is evaluated against today's ambient, not tomorrow's. There is no forward-looking `requiredCoolerCapacityForForecast` read.

## Verdict for this stage

**Reachable but partially misleading.** Orientation reads exist and mutate nothing, and the `dairy:tank` alert is correctly wired; however two of the three read paths publish a bogus cooler capacity, and heat-dome heat is not surfaced to the tank.

**Evidence:** `source-verified`; cooler-capacity discrepancy confirmed by `runtime-probed` seed `1` probe (see `verification.md`).

