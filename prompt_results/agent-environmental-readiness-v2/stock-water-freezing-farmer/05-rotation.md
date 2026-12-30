# Rotation

## Scope

`checkRotation`, `paddockWaterShare`, and whether frozen paddocks actually
get rested.

## Relevant design and code

- `lat.md/livestock-systems.md` — "the rotation and grazing water-freeze gates
  read the seeded day's minimum through `weatherForStateRead`; a
  caller-supplied `tMinC` is echoed as ignored".
- `src/farmbench/engine/grazing.ts#rotationGate` (line 474),
  `checkRotation` (line 512), `paddockWaterShare` (line 539).
- `src/farmbench/tools/registry/housing.ts#paddockTMinC` (line 72),
  `invokeCheckRotation` (line 796), `invokeRotatePasture` (line 619),
  `invokeHeatPaddockWater` (line 966).
- `src/farmbench/engine/observe-views.ts#paddockCleanReadout`.
- `src/farmbench/tools/tool-codes.ts` — the accepted result-code vocabulary.

## Runtime evidence (`runtime-probed`, seed `1`)

| Probe | Result |
|---|---|
| warm day (day 100), `establish_paddock` + `rotate_pasture` | `OK`; herd moves to `P-1`, `restDays` resets 0, `forageKgHa` drops |
| day 279 (−6.8 °C), `check_rotation` on a rested paddock (`waterHeated: false`) | **`HARNESS_ERROR`** — "tool check_rotation returned unregistered result code WATER_FROZEN" (`harness: true`) |
| day 279, `rotate_pasture` onto the frozen paddock | **`HARNESS_ERROR`** — same unregistered code |
| day 279, `check_rotation` on a heated paddock (`waterHeated: true`) | `OK` — `canRotate: true`, `drinkableWaterShare: 1`, `tMinC: −6.8` |
| warm day, `check_rotation` on a paddock with `restDays: 2` | **`HARNESS_ERROR`** — "unregistered result code PASTURE_REST_REQUIRED" |
| day 279, `heat_paddock_water paddock_id=P-COLD` | `OK`, 2,500 c, then `check_rotation` returns `OK` and `drinkableWaterShare: 1` |
| `stockWaterHeated` with a *different* paddock heated | `true` for the whole farm (see F-04) |

## What works

- `rotationGate` correctly refuses fence-down, frozen water
  (`waterFreezeFraction >= 0.5`) and insufficient rest (`PADDOCK_REST_DAYS_REQUIRED = 21`);
  `grazePaddock` scales intake by `paddockWaterShare`.
- The gate reads real weather via `weatherForStateRead` (fallback 10 °C only
  when the seed is missing); the caller `tMinC` is echoed as `ignoredArgs`.
  The previous "defaults to 10" caveat is therefore not a live bug in
  `paddockTMinC`.
- `heat_paddock_water` is a real priced escape (2,500 c) and opens the gate.
- `paddockCleanReadout` publishes `rotation.code` (`WATER_FROZEN`) and
  `waterHeated` in the observation.
- The vacated paddock is rested through `restHousingPaddock` when a rotation
  succeeds; a frozen destination cannot be entered.

## What is broken or missing for an AI agent

1. **`WATER_FROZEN` and `PASTURE_REST_REQUIRED` are not registered tool result
   codes** (F-01, highest severity). They are declared in
   `src/farmbench/engine/grazing.ts#GRAZING_ERRORS` and consumed by
   `check_rotation` / `rotate_pasture`, but neither appears in
   `TOOL_RESULT_CODES` / `DOMAIN_REJECTION_CODES` in
   `src/farmbench/tools/tool-codes.ts`. The dispatcher runs
   `requireToolResultCode(canonical)` (`runner/dispatcher.ts:741`) and turns
   any refused rotation into `HARNESS_ERROR` with `harness: true`. Every
   legitimate "water is frozen" or "paddock still resting" refusal is scored
   as a harness fault — this is the core rotation loop and it cannot be used
   safely by an agent.
2. **The rotation gate ignores the herd's installed trough heater** (F-09).
   `rotationGate` sees only `paddock.waterHeated`. A `manage_water_ops
   action=heater` (3,500 c) protects the herd's trough for the tick but does
   not open the paddock gate; the agent must also buy `heat_paddock_water`
   (2,500 c) for each paddock. Conversely, `heat_paddock_water` does not
   protect the tick's water sufficiency (F-04).
3. **No paddock water share in the observation** (F-09). Only the rotation
   code is published; `paddockWaterShare` (e.g. 0.325 at −7.3 °C) is only
   returned by the two rotation tools.
4. **`check_rotation`'s provider schema advertises `tMinC`, which the handler
   ignores.** The value comes back in `ignoredArgs`, but an LLM can believe it
   set the temperature.
5. **Rotation refusals carry no `enablingTool`.** A `WATER_FROZEN` refusal
   should name `heat_paddock_water`; a `PASTURE_REST_REQUIRED` refusal should
   name `manage_livestock`/the rest days remaining (the message does include
   that today) and the rest action.

## Fixes

- Add `WATER_FROZEN` and `PASTURE_REST_REQUIRED` to `TOOL_RESULT_CODES` and
  `DOMAIN_REJECTION_CODES` in `src/farmbench/tools/tool-codes.ts` (or map them
  to `PRECONDITION_FAILED` via `LEGACY_TOOL_CODE_ALIASES`), and add a unit
  test that invokes the dispatcher on a frozen/resting paddock and asserts the
  result is not a harness fault.
- Include `enablingTool: 'heat_paddock_water'` on `WATER_FROZEN` and the
  remaining rest days + `enablingTool` on `PASTURE_REST_REQUIRED` in both
  `invokeCheckRotation` and `invokeRotatePasture`.
- Feed `effectiveWaterHeated` into `rotationGate` (or document paddock
  heaters as the only rotation currency and mirror it into the tick).
- Publish `drinkableWaterShare: paddockWaterShare(...)` in
  `paddockCleanReadout`.
- Remove `tMinC` from the `check_rotation` provider schema.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed `1` warm-day establish/rotate and day-279 frozen
  rotation; rest-day refusal
- Outcome: **blocked** — the gate works internally but every refusal is
  returned as a harness error

