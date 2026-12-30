# Findings and fixes — mud-trafficability machine-wear farmer

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/47-mud-trafficability-machine-wear-farmer.md`.
Method: source reading plus fixed-seed runtime probes (`probes/probe-mud-trafficability.seed1.ts`,
seed `"1"`). No live model provider was called.

Severity: **Critical** = breaks the loop or corrupts the economics; **High** = makes a
documented mechanic unreachable or misreports a result; **Medium** = calibration or
observability defect; **Low** = polish.

| ID | Severity | One-line finding |
|---|---|---|
| F-01 | Critical | `TRAFFICABILITY` is not a registered tool result code → `start_work_order` on frozen/saturated ground returns `HARNESS_ERROR` (`harness: true`) |
| F-02 | High | `assessWorkWindow` ignores its `trafficable` argument for the `spray` verdict → spray reads open on frozen ground |
| F-03 | High | The `mud-trafficability-machine-wear-farmer` lens is a 1-day opening-state patch with no tool calls and `proxy` unset |
| F-04 | Medium | The WFPS 0.75 trafficability ceiling and the 0.85 compaction wet-base gate are unreachable on the opening loam (FC = 0.50 WFPS) |
| F-05 | Medium | Mud uses `waterMm/fieldCapacityMm` while the gate uses plant-available fraction → a trafficable field can be "mud" at 2.5× wear; no multiplier on `get_field_status` |
| F-06 | Medium | Mud has no direct breakdown-probability term (`machineBreakdownProbability` takes only regime/neglect/coldRisk) |
| F-07 | Low | `lat.md/crops.md` claims GDD is gated on trafficability; `agronomy.ts` accrues GDD unconditionally |
| F-08 | Low | The scheduler gates on the cached `field.trafficable` boolean while order creation gates on fresh `isTrafficable(field.soil)` |
| F-09 | Low | Forcing frozen work still needs winter diesel; a full summer tank cannot take winter grade (`TANK_FULL`) — "push through frost" dead end |
| F-10 | Low | `weatherWearDeltaPct` is a condition-point delta, not a percentage; pre-work wear is only in `get_observation`, not `get_field_status` |

---

## F-01 (Critical) — `TRAFFICABILITY` is not a registered result code

**Where:** `src/farmbench/engine/work-windows.ts` (lines 224, 231, 254, 292 produce
`code: 'TRAFFICABILITY'`), consumed by
`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (line 1097-1107), checked
by `src/farmbench/tools/tool-codes.ts#requireToolResultCode`.

**What is wrong.** `workWindowGateForOrder(state, operation, ...)` returns
`{code: 'TRAFFICABILITY'}` when the field is not trafficable. `TRAFFICABILITY` is **not** in
`CANONICAL_TOOL_ERROR_CODES` / `TOOL_RESULT_CODES` (the table registers `LIGHTNING_WINDOW`,
`SMOKE_RESTRICTED`, `WORK_WINDOW_CLOSED`, `FIELD_NOT_TRAFFICABLE`, `SOIL_SATURATED`,
`FROZEN_GROUND`, but not `TRAFFICABILITY`). `requireToolResultCode` throws and the dispatcher
classifies the call as a harness error.

`runtime-probed` (seed 1, F-001 frozen 0 °C):

```json
start_work_order { operation: "till", fieldId: "F-001" }
=> { "ok": false, "code": "HARNESS_ERROR", "harness": true,
     "data": { "tool": "start_work_order",
               "message": "tool start_work_order returned unregistered result code TRAFFICABILITY" } }
```

Same result on saturated soil (water 200 mm). `plant_field` on the same frozen field returns
the registered `FIELD_NOT_TRAFFICABLE` with `soilTrafficBlock: "frozen"`, so the two gates
disagree.

**Why it matters.** Every operation that goes through `createOperationWorkOrder` — till,
fertilize (via `createFertilizerWorkOrder` → `createOperationWorkOrder`), and any other
non-plant/harvest booking — becomes a harness fault on the exact winter/wet states this lens
exists to exercise. A harness fault is a non-rankable failure class in season scoring, so a
trafficability-aware agent is punished for consulting the soil.

**Fix.** In `src/farmbench/tools/tool-codes.ts`:

```ts
// CANONICAL_TOOL_ERROR_CODES / TOOL_RESULT_CODES / DOMAIN_REJECTION_CODES
'TRAFFICABILITY',
```

or, better, map the code at the source in
`src/farmbench/engine/work-windows.ts#assessWorkWindow`:

```ts
const trafficCode = frozen ? 'FROZEN_GROUND' : 'SOIL_SATURATED';
```

with `assessWorkWindow` receiving the soil reason (or `workWindowGateForOrder` looking up
`soilTrafficabilityReason(field.soil)` and substituting). Register `FROZEN_GROUND` /
`SOIL_SATURATED` are already in the code table.

**Regression test.** With F-001 at `temperatureC: 0`, `start_work_order {operation:'till'}`
must return `ok: false`, a registered domain code, `harness: false`, and an `enablingTool`.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-02 (High) — `assessWorkWindow` ignores `trafficable` for the spray verdict

**Where:** `src/farmbench/engine/work-windows.ts#assessWorkWindow` (line 200:
`const sprayTrafficable = resolvedOptions.sprayTrafficable ?? true;`), called without options
from `src/farmbench/tools/registry/work-windows.ts:48`,
`src/farmbench/engine/observe-views.ts:3231` (`projectWeatherView`) and
`src/farmbench/tools/registry-work-orders.ts:1097`
(`workWindowGateForOrder(state, operation, trafficable)`).

**What is wrong.** The positional `trafficable` argument defaults the harvest and outdoor
verdicts but is never used to default `sprayTrafficable`. `runtime-probed`: on a frozen field,
`manage_work_windows {action:'read', fieldId:'F-001'}` reports harvest/outdoor `closed` /
`TRAFFICABILITY`, but spray `marginal` / `OK`. The same wrong spray verdict is what
`get_observation`'s `weather.workWindow` publishes and what `get_field_microclimate` returns.
`createOperationWorkOrder`'s window gate therefore cannot close a `spray` booking on
trafficability (the dedicated `workWindowBlock` in `spray_field` passes the option explicitly
and does block, so the two gates disagree).

**Fix.**

```ts
// src/farmbench/engine/work-windows.ts#assessWorkWindow
const sprayTrafficable = resolvedOptions.sprayTrafficable ?? trafficable;
```

and add a unit test pinning `assessWorkWindow(state, false).spray.code === 'TRAFFICABILITY'`.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-03 (High) — the 365-day lens is a 1-day opening-state patch

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1058-1066`
(`fieldLens('mud-trafficability-machine-wear-farmer', ...)`),
`#fieldLens` (448), `src/farmbench/runner/scenario-library.ts:902`
(`horizonDays = days ?? spec.horizonDays ?? 1`), `src/farmbench/runner/lifecycle-drivers.ts:956-959`
(`runPhaseLoop(driverId, seed, days, [], options)`).

**What is wrong.**

1. The spec passes `{ compaction: 0, condition 95, resaleValueCents: 500_000 }` vs
   `{ compaction: 0.95, condition 25, resaleValueCents: 150_000 }`; no tool steps, no
   `horizonDays`.
2. `runLensCounterfactual` runs `horizonDays = 1` with `chores = []` (zero tool calls).
3. `proxy` is not set, so `runLensCounterfactual` reports the row as a real NAV delta.

`runtime-probed` (seed 1):

```json
{ "carefulNavCents": 22053421, "controlNavCents": 21998036,
  "navDeltaCents": 55385, "cashDeltaCents": 0, "pass": true }
```

The delta is the opening machine mark, not a season outcome. The 365-day reward/penalty
question is unanswered.

**Fix.** Immediately set `proxy: true` on the spec (last argument of `lensSpec`), or replace
`fieldLens(...)` with a `pairedLens(...)` supplying `horizonDays: 365` and a chore set that
(1) plants/tills, (2) forces one wet-day pass via `trafficOverride`, and (3) waits for
trafficability in the careful arm. Add a 5-day regression test asserting careful NAV > control
NAV from actual wear/fuel.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-04 (Medium) — WFPS ceilings are unreachable at the shipped texture

**Where:** `src/farmbench/engine/soil.ts#TRAFFICABILITY_MAX_WFPS` (412) and
`#fieldWaterFilledPoreSpace` (417), vs `#saturationWaterMm` (344) which is
`saturation × 1000`; `src/farmbench/engine/crop-operations.ts#compactionAfterPass` (460-467)
uses `wfps > 0.85`.

**What is wrong.** For the opening loam (`saturation: 0.4`, `fieldCapacityMm: 200`), pore
volume is 400 mm and WFPS at field capacity is 0.50. `TRAFFICABILITY_MAX_WFPS = 0.75` needs
300 mm (1.5× field capacity); the compaction gate (`> 0.85`) needs 340 mm. Normal drainage and
rain keep water below 200 mm, so neither fires; trafficability is then effectively
`frozen || PAW >= 0.85`, contradicting `lat.md/crops.md#Soil`'s description of the "live
WFPS ceiling" that stops a soaked profile.

**Fix.** Scale the ceiling to the field's own capacity, e.g.
`wfpsThreshold = 0.55` (≈ 220 mm here) or compare `waterMm / fieldCapacityMm` (0.85–0.95).
Update `TRAFFICABILITY_MAX_WFPS`/tests together, and gate `compactionAfterPass` from the same
helper.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-05 (Medium) — mud band and trafficability gate disagree; no multiplier on `get_field_status`

**Where:** `src/farmbench/engine/machinery.ts#MUD_WEAR_WATER_FRACTION` (147) and
`weatherWearMultiplier` (166), vs `src/farmbench/engine/soil.ts#soilTrafficabilityReason`
(466); `src/farmbench/engine/observe-views.ts:5440` publishes `workWearMultiplier` only in
`get_observation` field blocks.

**What is wrong.** `MUD_WEAR_WATER_FRACTION = 0.85` is `waterMm / fieldCapacityMm`, whereas
the gate uses `plantAvailableWaterFraction >= 0.85`. On the loam that means mud begins at
170 mm and the block at 182 mm. `runtime-probed`: `waterMm 175` is `trafficable` yet pays
2.5× wear (0.125 vs 0.050 pts/h) and `mudWorkHours: 5.66` with no override. `get_field_status`
does not publish `workWearMultiplier`, so the agent cannot see the mud band before working.

**Fix.** Derive `muddy` from the same `plantAvailableWaterFraction(soil)` (or expose a
`mudRisk` band on the field read), and add `workWearMultiplier` / `terrainFuelUpliftPct` to
`get_field_status` (reusing the helpers already used in `observe-views.ts`).

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-06 (Medium) — no direct mud contribution to breakdown probability

**Where:** `src/farmbench/engine/machinery.ts#machineBreakdownProbability` (304-325),
`src/farmbench/engine/machinery-system.ts:420-445` (uplift object) and
`#tillageImplementBreakageHazard` (487-508).

**What is wrong.** The uplift object has exactly `{ inRegime, neglectUplift, coldRisk }`.
Muddy/frozen work only raises future `breakdownHazard` indirectly by lowering condition. A
chance-based mud failure (shear pin, structural break) does not exist; the tillage implement
break curve ignores `weatherWearMultiplier`.

**Fix.** Add `trafficRiskUplift` to the uplift object and to `machineBreakdownProbability`,
computed from `weatherWearMultiplier(weather)` (e.g. `0.05 × (multiplier − 1)`), and pass the
same weather context into `tillageImplementBreakageHazard`. Pin with a `runtime-probed` test on
a forced saturated pass.

**Evidence class:** `source-verified` + `runtime-probed` (context reachable).

---

## F-07 (Low) — GDD is not gated on trafficability despite the doc

**Where:** `src/farmbench/engine/agronomy.ts:1408-1422` (`const cropGdd = field.cropStand ===
undefined || frost ? 0 : quarterlyCropGdd(...)`), `lat.md/crops.md#Crop development`.

**What is wrong.** The doc says "GDD accrues only while the seedbed is trafficable and the
thermal gate is open". `trafficable` is computed at line 1500 after `cropGdd` is computed and
is never used by it. A waterlogged stand keeps accruing thermal time.

**Fix.** Either gate: `const cropGdd = ... || !trafficable ? 0 : quarterlyCropGdd(...)`
(move the `trafficable` computation above), or delete the sentence from the doc.

**Evidence class:** `source-verified` + `doc-verified`.

---

## F-08 (Low) — scheduler reads the cached boolean; order tools read live soil

**Where:** `src/farmbench/engine/scheduler/index.ts:986, 1264, 1834, 1912`
(`!field.trafficable`), vs `src/farmbench/tools/registry-work-orders.ts:1100`
(`isTrafficable(field.soil)`).

**What is wrong.** The agronomy pass rewrites `field.trafficable` every quarter-day tick
(`agronomy.ts:1497-1600`), so the cached flag is current to one tick. A tool that mutates
`field.soil` (or a scheduler pass ordered before agronomy) can see a stale flag.
`runtime-probed`: forcing `trafficable: false` while soil stayed moist was overwritten true by
the agronomy pass and the order ran.

**Fix.** Introduce one helper `isFieldWorkable(field) = field.trafficable ||
isTrafficable(field.soil)` and use it in both the scheduler and the order tools; keep the
agronomy write as the cached projection.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-09 (Low) — forcing frozen work has a winter-diesel dead end

**Where:** `src/farmbench/engine/scheduler/machine-capability.ts` (`COLD_START_REFUSED`),
`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (`TANK_FULL`).

**What is wrong.** `runtime-probed`: frozen field + `trafficOverride: true` + the opening full
summer tank → `activate_work_order` returns `COLD_START_REFUSED` ("summer diesel cannot start
a cold machine"). The opening tank (250 L) is full and `refuel` refuses to switch grade
(`TANK_FULL`) because no drain tool exists. The only way to work frozen ground is to have
burned the tank down first (e.g. after summer work) and then refuel winter.

**Fix.** Add a bounded `drainFirst` option to `refuel` (disposal charge) or a `drainTank`
action, and mention the requirement in the `COLD_START_REFUSED` payload alongside
`enablingTool: refuel`.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-10 (Low) — `weatherWearDeltaPct` name and publishing

**Where:** `src/farmbench/engine/machinery.ts:271-274`; `observe-views.ts:4009, 5440`;
`src/farmbench/tools/registry/machinery.ts:784-785`.

**What is wrong.** The field is `wearPoints - baseWear` in condition points, not a percentage
(runtime: 2.5049 for a 4.29-point loss). `workWearMultiplier`/`terrainFuelUpliftPct` are
published only in `get_observation`'s field blocks, not `get_field_status`; the pre-work
multiplier is also not scaled by an override an agent might pass.

**Fix.** Rename to `weatherWearDeltaPoints` (keep the old key as alias), or multiply by 100;
add the field-level multiplier to `get_field_status`.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## Resolved since the matching audit (recorded, not re-opened)

- **F-03 (prior, partial) — harvest/work window trafficability**: `workWindowOperationForOrder`
  now routes every operation into `spray`/`harvest`/`outdoor`, so a `till`/`fertilize`
  booking on frozen ground reaches the window gate instead of bypassing it
  (`runtime-probed`: `start_work_order` on frozen returns a trafficability verdict, not an
  open window).
- **Night frozen pause consults soil truth**: `createMachinerySystem` checks
  `soilTrafficabilityReason(field.soil) === 'frozen'` at the wear pass and skips wear for a
  paused frozen order (`machinery-system.ts:280-310`), so no wear is posted while frozen
  (`runtime-probed`: frozen mid-order leaves condition/engine hours/fuel unchanged).
- **Remaining high-priority caveat (confirmed)**: order creation still has no route-level
  `TRAFFICABILITY` code (F-01) and the scheduler gates on the cached boolean (F-08).

---

## Implementation status (2026-12-30)

All findings were implemented at the root cause in the current tree and verified with
targeted checks. No full test suite or golden/reference regeneration was run.

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/tools/tool-codes.ts` registers `TRAFFICABILITY` in `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES`; `workWindowGateForOrder` returns it with `enablingTool: install_tile`. | `bun test tests/unit/engine/w8-environmental-readiness.test.ts` → *frozen and saturated till bookings are registered domain rejections*: `code === 'TRAFFICABILITY'`, `isDomainRejectionCode(code)` true, `enablingTool` present. |
| F-02 | High | Implemented and verified | `src/farmbench/engine/work-windows.ts#assessWorkWindow`: `sprayTrafficable = resolvedOptions.sprayTrafficable ?? trafficable`. | same test file → *spray work window honours trafficability*: `assessWorkWindow(state,false).spray.code === 'TRAFFICABILITY'` and `manage_work_windows read` reports spray closed. |
| F-03 | High | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts` marks the lens `proxy: true` and labels the seam `field.compaction + machine wear (opening-state proxy)`. | same test file → *mud-trafficability lens is flagged as an opening-state proxy*. |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/soil.ts#TRAFFICABILITY_MAX_WFPS` recalibrated `0.75 → 0.50` (reachable at field capacity); `src/farmbench/engine/crop-operations.ts#compactionAfterPass` uses plant-available fraction `>= 0.85` when capacity/wilting are present (WFPS `> 0.85` only as legacy fallback). | same test file → *mud wear shares the trafficability PAW basis and wet compaction is reachable* (loam at FC non-trafficable; `wetBase` 0.25). |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/machinery.ts#MachineWeatherContext.plantAvailableWaterFraction` + `weatherWearMultiplier`/`terrainFuelUplift` prefer PAW; `machinery-system.ts#workWeatherContext`, `observe-views.ts` wear context; `observability.ts#get_field_status` publishes `workWearMultiplier`, `terrainFuelUpliftPct`, `mudRisk`, thresholds and `daysToTrafficable`. | same test file → *get_field_status publishes pre-work wear and thresholds…* plus the mud PAW basis assertion. |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/machinery.ts#trafficRiskUplift` and `machineBreakdownProbability` traffic-risk term; `machinery-system.ts` passes `trafficRiskUplift(weather)` into the roll and passes weather context to `tillageImplementBreakageHazard`. | same test file → *mud raises breakdown probability and tillage implement breakage*. |
| F-07 | Low | Implemented and verified | `lat.md/crops.md#Crop development` aligned to behavior (GDD is thermal-gate only); `lat.md/weather.md` threshold wording updated. | doc-verified; no runtime change. |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#fieldWorkable` (live soil + tile reopen, flood blocks); used by `scheduler/index.ts#schedulerFieldWorkable` (all four gates + dispatch window), `tools/registry-work-orders.ts`, `tools/registry-work-order-planting.ts`, `tools/work-window-gates.ts`. | same test file → *fieldWorkable prefers live soil and respects flood*. |
| F-09 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery-logistics.ts#refuel` `drainFirst` disposal + `TANK_FULL` hint; `src/farmbench/engine/scheduler/machine-capability.ts` `COLD_START_REFUSED` `operationalHint`. | same test file → *forcing frozen work can swap a full summer tank for winter grade* (`drainFirst: true` → `OK` → activation `OK`). |
| F-10 | Low | Implemented and verified | `src/farmbench/engine/machinery.ts` persists`weatherWearDeltaPoints` alongside the legacy `weatherWearDeltaPct` alias; `tools/registry/machinery.ts` publishes both; `observability.ts` publishes field-level multipliers. | same test file → *get_field_status publishes pre-work wear and thresholds…* asserts `weatherWearDeltaPoints === 0`. |

### Behaviour changes recorded

- The mud wear band now uses the same plant-available water fraction as the trafficability
  gate: a trafficable loam at `waterMm = 175` (PAW ≈ 0.79) no longer pays the 2.5× mud wear;
  saturated ground (PAW ≥ 0.85) does, and forced saturated passes pay 2.5 × 1.5 = 3.75×.
- `TRAFFICABILITY_MAX_WFPS` is `0.50`, so the published `trafficabilityMaxWfps` field changed
  from `0.75` to `0.5`.
- `get_field_status` now includes `trafficabilityMaxWfps`, `trafficabilityMaxWaterFraction`,
  `daysToTrafficable`, `workWindow`, `workWearMultiplier`, `terrainFuelUpliftPct`, `mudRisk`
  and the wet-ground `dryBeforeWork` hint.
- 21-day auto-cancel responses now include `fieldId` and `soilTrafficBlock` so the agent can
  distinguish weather from a bug.

### Design boundaries (stage-doc ideas, not findings)

These are documented design choices rather than defects, so they were kept as-is to avoid
changing unrelated seeded references: the work-window seam is opt-in per `lat.md/weather.md`;
the queued-order notice and the 5-point per-tick wear cap retain their current shape; and the
forced-pass penalty is machine-only (as `lat.md/machinery-labor.md` states).
