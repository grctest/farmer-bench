# Stage 2 — Wait-or-go

**Does trafficability actually gate fieldwork, and can the cost of waiting versus rutting be exercised by the agent?**

## Intended behavior

`lat.md/crops.md#Crops and soil#Soil` says `isTrafficable` gates fieldwork. `lat.md/weather.md#Weather and climate#Work windows` says work-window reads combine smoke, lightning and field trafficability. `lat.md/scheduler.md#Work scheduling#Carry-over and resume` describes paused orders resuming when conditions are met, and `lat.md/tools.md#Agent tools#Tool registry` says work orders are the single mutation path for field operations. A structure guardian expects a wet field to refuse a pass, hold the order, and reopen after drainage or drying.

## What works now

- `isTrafficable` (`src/farmbench/engine/soil.ts:444`) is a real fraction test (`waterMm` relative to wilting point/field capacity, plus a `temperatureC < 2` freeze gate). The agronomy tick recomputes `field.trafficable` every phase from `isTrafficable(soil) || tileReopensField(...)` and flood state (`src/farmbench/engine/agronomy.ts:669-689`), persisting it at `:746`. This is genuine state mutation, not a notice.
- Planting and harvesting creation refuse a non-trafficable field with `FIELD_NOT_TRAFFICABLE` (`src/farmbench/tools/registry-work-order-planting.ts:192-194`, `src/farmbench/tools/registry-work-order-harvest.ts:70-72`), a registered canonical code (`src/farmbench/tools/tool-codes.ts:149`).
- The scheduler pauses active orders on a non-trafficable field with reason `weather` (`src/farmbench/engine/scheduler/index.ts:382-398`) and auto-resumes them once the field is trafficable and a qualified operator is free (`:826-841`). Probe: a `till` order activated with `W-owner` and `chisel_plow_12ft` progressed to `complete`, and a 120-day loop showed no stale pause.
- No-till refusal of a `till` order is enforced (`TILLAGE_SYSTEM_CONFLICT`, `src/farmbench/tools/registry-work-orders.ts:184-190`); probe confirmed.

## What is broken / missing now

- **The wet-field decision never arises on seed 1.** In a 365-day seed-1 probe, soil water peaked at **144.1 mm** against a 200 mm field capacity (72%), below the 95% threshold (190 mm) that `isTrafficable` uses. All **90** non-trafficable days were freeze-driven (`temperatureC < 2`), not wet-driven; `wetByWater` (non-trafficable with temp >= 2) counted **0**. Consequently `tileReopensField` (`src/farmbench/engine/tile-drainage.ts:194-221`) is never the reason a field reopens. (CT-05)
- **The refusal gives no enabling tool.** `FIELD_NOT_TRAFFICABLE` returns only `{ fieldId }`; unlike `irrigate_run` (`src/farmbench/tools/registry-work-orders.ts:211-219`) and proposed-order hints (`:1352-1367`), it never names `install_tile`, `manage_water_ops` or a wait action. (CT-03)
- **Spray orders are not trafficability-gated.** `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:855-974`) checks product, rate, changeover, zones and ticket terms but never `field.trafficable`. A structure guardian can spray a field that plant/harvest refuse. Probe: spray with a wet/frozen field would still be booked. (CT-03)
- **`drainageTrafficabilityGain` is dead.** The named helper (`src/farmbench/engine/tile-drainage.ts:183-187`, a flat `0.25` for tiled fields) has no caller; the live path uses `tileReopensField` instead. (CT-02/CT-07)

## Exact fixes

1. Add `enablingTool: 'install_tile'` (and a `wait` hint) to `FIELD_NOT_TRAFFICABLE` data in `src/farmbench/tools/registry-work-order-planting.ts:193` and `src/farmbench/tools/registry-work-order-harvest.ts:71`; classify it through `toolStatusForCode` as `rejected` with an actionable hint.
2. In `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, after field lookup (`:862-865`), refuse when `!field.trafficable` with the same code and `enablingTool`.
3. Either call `drainageTrafficabilityGain(field.drainage)` from `src/farmbench/engine/agronomy.ts:679-689` to widen the trafficable threshold on tiled fields, or delete the helper so the docs stop implying a second mechanic.
4. To make the wait-or-go decision exercisable on the reference seed, calibrate precipitation/soil-water flux so a saturated window occurs (or add a storm/flood scenario seed); document the seed-1 freeze-only behaviour in `lat.md/weather.md#Work windows` until then.

## Status

CT-03 NEW (High, shared with stage 6), CT-05 NEW (Medium), CT-02/CT-07 NEW (Low/High).
