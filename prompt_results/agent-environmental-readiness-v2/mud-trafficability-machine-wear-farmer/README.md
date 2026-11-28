# Mud-trafficability machine-wear farmer — agentic readiness audit (v2, re-run)

## Verdict

**Trafficability, work-order pauses and weather-driven wear are live and consequential; four wiring/disclosure gaps remain, and the profit lens is still a 1-day proxy.** Soils return reason-specific `frozen`/`saturated` blocks, the scheduler pauses orders and auto-resumes, and muddy/frozen/forced work applies real wear and fuel uplifts. Still broken: the scheduler gates on a persisted boolean rather than live soil truth; work windows close only `outdoor` (not spray/harvest) for trafficability; `machineFuelBurnL` has no internal weather term; the documented wet threshold (95%) does not match source (0.85/0.75).

Evidence labels: **source-verified**, **runtime-probed** (read-only Node TS-strip calls), **committed-artifact**. No live provider; nothing outside this folder modified.

## Lens

Mud, frost and machine wear only: does soil block fieldwork and add wear, or is it advisory? Out of scope: nutrient math, pest control, marketing except where trafficability changes them.

## Key design docs (read first)

`lat.md/crops.md`, `lat.md/machinery-labor.md`, `lat.md/season-workflows.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` (`:400`), `#TRAFFICABILITY_MAX_WFPS = 0.75` (`:408`), `#soilTrafficabilityReason` (`:462-472`) → `frozen`/`saturated`/`trafficable`.
- `scheduler/index.ts#trafficOverrideFor` (`:591`), `!field.trafficable && !trafficOverrideFor(order)` gates (`:827,1072,1432,1490`), `WORK_ORDER_PAUSED` (`:749,781,818,846`).
- `machinery-system.ts:262` does call `soilTrafficabilityReason(field.soil) === 'frozen'` for a separate frozen pause; cold-risk cast `trafficOverride` at `:305-309`.
- `work-windows.ts#assessWorkWindow` (`:122-175`): spray/harvest from lightning/smoke only; `TRAFFICABILITY` only in `outdoor` (`:141-147,157-174`).
- `machinery.ts#weatherWearMultiplier` (`:152-175`, 2.5 muddy / 1.6 frozen / ×1.5 forced), `#terrainFuelUplift` (`:178-197`, 0.15/0.05/+0.1), `#machineFuelBurnL` (`:1280-1304`, accepts calibration/terrain uplift args only).
- `observe.ts:1947` `mudWorkHours`; `observe-alerts.ts:1120-1126`.
- `runner/lifecycle-drivers-environmental.ts#fieldLens` (`:425-439`), id (`:965-971`); `scenario-library.ts:791` (`days = 1`).

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Trafficability](stage-2-trafficability.md) · 3. [Work windows](stage-3-work-windows.md) · 4. [Scheduling](stage-4-scheduling.md) · 5. [Wear and fuel](stage-5-wear-and-fuel.md) · 6. [Consequence](stage-6-consequence.md) · 7. [Profit](stage-7-profit.md)

## What works (source-verified + runtime-probed)

- Reason-specific block from `soil.ts:462-472`, shared with contractor bookings (`coop-system.ts`).
- Real order pauses with `WORK_ORDER_PAUSED` + `advance_one_day` enabling tool and auto-resume (`scheduler/index.ts:749-849`).
- **Runtime-probed:** `weatherWearMultiplier` muddy 2.5 / frozen 1.6; `terrainFuelUplift` muddy 0.15 / frozen 0.05; with forced override ×1.5 wear / +0.1 fuel.
- `mudWorkHours` observation + enabling alert.

## What is broken / missing for an AI agent

1. **High** — profit lens is a 1-day compaction/condition proxy (`lifecycle-drivers-environmental.ts:965-971`; `scenario-library.ts:791`).
2. **Medium** — scheduler gates on `field.trafficable` boolean, not live `soilTrafficabilityReason` (`scheduler/index.ts:827`).
3. **Medium** — work windows close only `outdoor` for trafficability, not spray/harvest (`work-windows.ts:122-175`).
4. **Medium** — `machineFuelBurnL` has no internal weather term (`machinery.ts:1280-1304`).
5. **Low** — docs say ~95% wet threshold vs source 0.85/0.75; `trafficOverride` is read via a cast, not a priced tool argument.

## Previously-reported items that no longer reproduce

None: all five prior findings still reproduce against current source.

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
