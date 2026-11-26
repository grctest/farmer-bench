# Stage 3 — Best and worst conditions

**Gate result: Partial.** The cooling model is driven by real seeded weather (ambient) and real work-order conditions (soil water/soil temperature/freeze/force override), and the three wear multipliers are live where field work happens. The advertised *location* factors — shade, ventilation, sealed lid, clean tank, direct sun, compressor power — have no persisted state and no consumer, and the observation builder does not show tank temperature/headroom before a pickup decision (the herd care view does, with a wrong dump-share flag).

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| Target 3 °C / safe max 4 °C / full dump 9 °C / ambient 20 °C / +3 °C per failure tick | source-verified | `src/farmbench/engine/dairy-operations.ts:84-98` | Exposed, Effective |
| Ambient heat uses real weather `tMaxC`, not a hardcoded 20 °C label | source-verified | `src/farmbench/engine/livestock-tick.ts:1001` (`ambientC: runWx.tMaxC`); `dairy-operations.ts:124-145` | Effective |
| Failure rise is a flat +3 °C/tick independent of ambient; passive gain capped at 4 °C | source-verified | `dairy-operations.ts:90`, `:124-134`, `:96-98` | Effective |
| Mud ×2.5, frozen ×1.6, forced ×1.5 multipliers are live on working machines | source-verified | `src/farmbench/engine/machinery.ts:74-118`; caller `src/farmbench/engine/machinery-system.ts:174-183,232,249` | Effective |
| Cold-season wearFactor 2 vs mild 0.5 | source-verified | `machinery-system.ts:218` | Effective |
| No shade/lid/ventilation/sun/cleanliness/compressor-power state exists | source-verified | exhaustive search of `src/`; `HerdCoolerState` only `capacityCPerTick`, `working`, service stamps (`dairy-operations.ts:148-154`) | Effective — **fails** |
| Observation exposes `tankTempC`, `coolerWorking`, `coolerCapacityCPerTick`, but a binary `dumpShare` | source-verified | `src/farmbench/engine/observe-views.ts:1682-1716`; alert `src/farmbench/engine/observe-alerts.ts:998-1005` | Observable — partial |
| Cooler-failure event 0.02/yr, 2 ticks | committed-artifact | `src/farmbench/catalog/data/events/events.json:113-119` | Reachable — weak |

## Full trace

**Public tool / exact schema.** No tool exposes shade/lid/ventilation/cleanliness or ambient override. `get_dairy_status` action on `manage_dairy` (`src/farmbench/tools/registry/animal-care.ts:1337-1351`) publishes persisted `tankTempC`, cooler and `dumpShare`. `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:184-304`) publishes `freezing`, `freezingBasis`, `weatherWearDeltaPct`, `mudWorkHours`, `coldStartRiskPct`. Provider schema for `manage_dairy`: `['action','herdId','herd_id','tankTempC']`; `tankTempC` is accepted but only echoed as observed, never used for the engine decision (`registry-livestock.ts:826-831`).

**Registration / availability predicate.** `manage_dairy` order 94.5, domain `livestock`, phase M/A/E (`animal-care.ts:1230-1238`); available irrespective of herd presence (handler returns `UNKNOWN_HERD`). `get_machinery_status` order 43, phase `*`, no availability predicate. No duplicates; `registry.ts:432-441`.

**Handler.** `manage_dairy get_dairy_status` reads `herd.tankTempC ?? 3`, the herd cooler seam, and computes `requiredCoolerCapacityCPerTick(ambientC, tankTempC)` from live weather (`animal-care.ts:1250-1263,1337-1351`). `cool_tank`/`service_cooler` handlers are stage 4/11.

**Engine mutation.** Every tick, `createLivestockSystem` derives `coolerFailure` from the live event (`src/farmbench/engine/livestock.ts:361-365`), reads `coolerForHerd`, and calls `dairyTankTick` with `ambientC: runWx.tMaxC` (`livestock-tick.ts:992-1005`). `nextTankTempC` computes `passive = min(4, (ambient - current) × 0.12)` and `failure = +3`, subtracts cooler capacity, clamps to `[3, ambient]` (`dairy-operations.ts:106-147`). The wear path `applyMachineWear` uses `weatherWearMultiplier(weather)` where `weather` is derived from field soil water/temperature or weather `tMin/tMax`, with `trafficOverride` from order `effectData` (`machinery-system.ts:97-140,168-183`).

**Scheduler / Night caller.** `livestock` runs before `machinery` in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:26-43`); wear/dump settle in their respective systems each phase, with full dump applied at night (`livestock-tick.ts:1153`).

**Persisted state + invariants.** `herd.tankTempC`, `herd.cooler.{capacityCPerTick,working,lastService*}` persist (`livestock-tick.ts:1150-1153`; `animal-care.ts:1316-1323`). Machine wear persists `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct` (`machinery.ts:189-196`). `assertLivestock` checks `productUnits >= 0` but does not bound `tankTempC` (`invariants-livestock.ts:262-273`); `nextTankTempC` itself clamps to `[3, ambient]`.

**Observation / alert.** Warm-tank alert fires when `tankTempC > 3` with message "call cool_tank" but `enablingTool: 'manage_livestock'` (`observe-alerts.ts:998-1005`); herd view reports `dumpShare: temp>3 || cooler off ? 1 : 0` (`observe-views.ts:1695-1696`) instead of the graded share. Correct graded share is available only via `manage_dairy get_dairy_status`.

**Ledger / NAV settlement.** Cooling is physically free by default (cooler seam is nominal and no energy bill is posted); `service_cooler`/`cool_tank` post costs (stage 4). Wear adjustments recompute machine resale via `withRecomputedResale` (`machinery.ts:286-298`), which reaches NAV (`scoring.ts:461`). No weather condition posts cash directly.

**Evidence class:** `source-verified` for code paths; `committed-artifact` for the event probability; no `runtime-probed` evidence.

## Findings

- **BT-07 (High)** — observation `dumpShare` is binary `>3 °C` while engine `tankDumpShare` is graded 0 at ≤4 °C, fractional 4–9 °C, 1 at ≥9 °C; warm-tank alert names the wrong enabling tool. Fix: import `tankDumpShare` in `observe-views.ts:1695` and set `enablingTool: 'manage_dairy'` in `observe-alerts.ts:1004`.
- **BT-08 (High)** — at 0.02 annual probability and 2-tick duration, the cooler-failure event is almost never realized in a 365-day run; the advertised failure/recovery loop is effectively dead on a normal seed. Fix: raise the catalog rate or expose a scenario knob; do not infer reachability from "probability > 0".
- **BT-01 (Cross-stage)** — none of the location factors have state; ambient alone drives cooling. Fix is the machine-bound cooler seam in stage 1/2.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-07 | Tank at 5 °C: herd observation `dumpShare ≈ 0.14`, tool `get_dairy_status` `dumpShare ≈ 0.14`, alert enabling tool `manage_dairy`. | Current: observation reports `dumpShare: 1` at 5 °C and the alert points at `manage_livestock`. |
| BT-08 | Over many seeds a cooler-failure notice appears, tank warms 3→6→9, and an uncovered night dumps milk; a fixed scenario seed forces the event for regression. | Current: on 98% of single-year seeds no failure event occurs, so `+3 °C/tick` and `tankDumpNotice COOLER` are never exercised. |
