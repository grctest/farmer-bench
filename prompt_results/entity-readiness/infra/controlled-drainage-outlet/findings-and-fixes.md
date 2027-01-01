# Findings and fixes

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree for `prompts/plan-prompt/infra-12-controlled-drainage-outlet.md`.

Method: source-first verification. Evidence class `source-verified` only — runtime behaviour was not re-probed. No `src/`, test, catalog, config or `lat.md/` file was modified.

| ID | Severity | Title | Status |
|---|---|---|---|
| F-O1 | Medium | Controlled-retention age ramp never reaches the effective drainage coefficient | Implemented and verified (see Implementation status) |
| F-O2 | Low | Blocked outlet is invisible in `manage_water_ops status` and raises no water-ops alert | Implemented and verified (see Implementation status) |
| F-O3 | Low | `lat.md` claims trafficability gates GDD; agronomy does not implement it | Implemented and verified — documentation already aligned |
| F-O4 | Low | No fixed-seed controlled-vs-free yield/work-window/leaching comparison (F-D2) | Implemented and verified (see Implementation status) |

## F-O1 — Medium — Controlled-retention age ramp never reaches the effective drainage coefficient

**Where.** `src/farmbench/engine/tile-drainage.ts#outletControlFactor` (lines 8-17) and its only caller `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (line 274).

**What.** `outletControlFactor` accepts an optional `currentDay` and falls back to `field.outletSetDay ?? 0`. The only caller never passes it, so `currentDay === outletSetDay`, `age = 0`, and `controlledDrainageRetention` returns the floor `0.35` forever. The documented ramp (`0.35 + age/100`, capped at `0.60`) reaches only `agronomy-field-weather.ts:295` and the `get_drainage_status` readout (`infrastructure.ts:1111`), not the coefficient that caps daily tile drainage, sets `drainageTrafficabilityGain`, feeds `tileReopensField`, prices `fieldTileValueCents`, and adds the controlled blowout push (`tile-drainage.ts:585`). The wet-period override (`controlledDrainageRetention` returns 0 when water ≥ field capacity) is likewise not a coefficient input, so a "release in a wet period" field still drains at 65% of design.

**Exact fix.** Thread the current crop day (and, on the wet-release path, the water/field-capacity pair) into the coefficient:

- `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`: add an optional second parameter `currentDay?: number` (and optional `wetness?: { waterMm; fieldCapacityMm }`) and call `outletControlFactor(field, currentDay, wetness)`.
- `src/farmbench/engine/tile-drainage.ts#outletControlFactor`: forward both to `controlledDrainageRetention`.
- Callers that hold a clock should pass `state.clock.day`: `src/farmbench/engine/agronomy.ts` (tile reopen call), `src/farmbench/engine/scoring.ts#fieldTileValueCents`, `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/spatial/grid-tick.ts`.

**Regression scenarios.**

- Positive: seed `scenario-farm-year`, ruleset `realism_v1`, scenario `farm-year-1y`; set a tiled field to `controlled` on day 1. On day 30 `effectiveDrainageCoefficientMmPerDay(drainage, 30)` must equal `design × 0.4`, matching `retentionPct = 60`; on day 5 it must equal `design × 0.65` (retention 35%). With `waterMm ≥ fieldCapacityMm`, the effective coefficient must return to `design` (full release).
- Negative: a `free` outlet must return the unmodified coefficient at every day; a `blocked` outlet must remain `design × 0.25` independent of retention and current day; a field with `field.drainage === undefined` must return 0.

## F-O2 — Low — Blocked outlet is invisible in `manage_water_ops status` and raises no water-ops alert

**Where.** `src/farmbench/tools/registry/water-operations.ts` lines 379-388 (`status.outlets`) and `src/farmbench/engine/water-operations.ts#waterOpsAlerts`; `src/farmbench/tools/registry/infrastructure.ts` lines 1130-1139 (`enablingTool`).

**What.** `status.outlets` filters on `field.drainage?.outletControl !== undefined`, so a field that was only blocked (never given a mode) is omitted, and the projection never includes `outletBlocked`. `waterOpsAlerts` has no blocked-outlet alert. `get_drainage_status` sets `enablingTool: 'manage_water_ops'` for any installed, unblown tile even when the outlet is blocked, so the read does not name `action:unblock`.

**Exact fix.** In `registry/water-operations.ts` filter `outletControl !== undefined || outletBlocked === true` and add `outletBlocked: field.drainage?.outletBlocked === true` to each outlet row; add a `waterOpsAlerts` entry when a field has `outletBlocked === true` with `enablingTool: 'manage_water_ops action:unblock'`; in `infrastructure.ts` branch `enablingTool` to `'manage_water_ops action:unblock'` when `drainage.outletBlocked === true`.

**Regression scenarios.**

- Positive: block a tiled field without setting a mode, call `manage_water_ops action:status`; it must contain an outlet row with `outletBlocked: true`, and the status alerts must include the blocked alert with `enablingTool: 'manage_water_ops action:unblock'`.
- Negative: a field with a free, unblocked outlet must produce no blocked alert and must keep `outletBlocked: false` in the row; a field with no drainage must not gain an outlet row.

## F-O3 — Low — `lat.md` claims trafficability gates GDD; agronomy does not implement it

**Where.** `lat.md/crops.md` (Soil section: "GDD accrues only while the seedbed is trafficable and the thermal gate is open") vs `src/farmbench/engine/agronomy.ts` lines 1408-1422 and 1491-1504.

**What.** `cropGdd` is computed before `trafficable` and only gates on `frost`; `trafficable` is written to the field but never passed into `quarterlyCropGdd`. So the documented trafficability consequence on growing degree-days does not exist in source. This sits adjacent to the outlet entity because it is one of the two places the audit expected the water state to reach yield.

**Exact fix.** Either (a) pass the resolved `trafficable` flag into the GDD term in `src/farmbench/engine/agronomy.ts` (zero the tick's GDD when `trafficable === false`, after the existing `SoilTrafficable || tileReopensField` resolution), or (b) if the rule is intentionally advisory, amend the `lat.md/crops.md` sentence to state that trafficability gates work orders and the waterlogging stress factor only. Prefer (a) since the doc is the intent.

**Regression scenarios.**

- Positive: on a saturated, untrafficable field with an installed tile, a tick must produce `cropGdd === 0` (and, once the field is trafficable again, resume GDD accrual).
- Negative: a frozen field must still produce 0 GDD; an already-trafficable field must accrue unchanged GDD, and `trafficOverride` must not silently grant GDD unless explicitly intended.

## F-O4 — Low — No fixed-seed controlled-vs-free comparison (F-D2 remains open)

**Where.** Verification gap across `src/` and the audit record; no engine test or committed artifact pairs a controlled outlet against a free outlet on the same seed.

**What.** Every consequence claim in `05-consequence.md` is source-verified arithmetic or code reading. There is no seed-pinned measurement of the yield, work-window or leaching delta, so the direction and magnitude of the economic effect remain unproven at runtime. F-D2 is not resolved.

**Exact fix.** Add a seed-pinned engine regression (e.g. in `tests/` alongside the tile-drainage tests) that builds the same `farm-year-1y` / `scenario-farm-year` state twice, calls `setDrainageOutlet(..., 'controlled')` on one and `'free'` on the other, runs the agronomy + scheduler ticks, and asserts ordered deltas: controlled soil water ≥ free, controlled `trafficable` ≤ free, controlled `drainageTrafficabilityGain` ≤ free, controlled leaching ≤ free, and a persisted `workOrder` pause count difference.

**Regression scenarios.**

- Positive: the paired test must fail if `controlledDrainageRetention` is stubbed to 0 or if `effectiveDrainageCoefficientMmPerDay` ignores `outletControl`.
- Negative: running the same pair with the field undrained must produce identical soil water and trafficability for both branches (no phantom outlet effect), and a `free` outlet must match the never-installed-outlet branch exactly.

## Non-defect observations

- **O-1 (NAV valuation of a management choice).** Switching a tile from `free` to `controlled` immediately lowers `fieldTileValueCents` by 35% (65% for a blocked outlet) because `scoring.ts:833` ratchets the asset to `effective/design`. Source-verified, consistent with the "condition- and effective-coefficient-priced" comment, but it taxes an otherwise conservation-minded setting. Recorded as an economic observation, not a bug.
- **O-2 (Compounding holds).** A controlled outlet lowers drainage in two independent ways — the retention threshold in `tileDrainageForSoilWater` and the 0.65 coefficient cap — which is a design choice, not a defect. Worth documenting if F-O1 is fixed so the ramp and the cap are intentional.
- **F-D1 re-check.** `registry/infrastructure.ts` now projects `outletControl`, `outletBlocked`, `outletSetDay` and `retentionPct` (lines 1107-1112), and `get_field_status` discloses mode/blocked (`observe-views.ts:5675-5680`). Resolved; not re-reported.

## Implementation status (2026-01-01)

All four findings are now implemented and verified with targeted engine regression tests. Work started from an already-partially-remediated tree (the current-day threading of F-O1 and the status blocked-row projection of F-O2 were already present); this pass closed the remaining gaps.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-O1 | Medium | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#outletControlFactor` and `#effectiveDrainageCoefficientMmPerDay` now take an optional `wetness?: { waterMm; fieldCapacityMm }` and forward it to `controlledDrainageRetention`; `#tileReopensField` passes wetness; a blocked outlet (`outletBlocked === true`) no longer compounds the controlled-retention factor (`control` is 1 when blocked). | `tests/unit/engine/controlled-drainage-outlet-readiness.test.ts` → `F-O1 ...` (2 tests): age ramp `day 1 = design × 0.65`, `day 30 = design × 0.40`; wet release `waterMm 250 / fieldCapacity 200 → design`; free = design; blocked = `design × 0.25` with and without `controlled`; tile-less = 0. |
| F-O2 | Low | Implemented and verified | `src/farmbench/engine/water-operations.ts#waterOpsAlerts` raises `waterops:outlet_blocked:<fieldId>` with `enablingTool: 'manage_water_ops action:unblock'`; `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status` branches its `enablingTool` to `'manage_water_ops action:unblock'` when `drainage.outletBlocked === true`. (The status outlet projection already included blocked-only rows and `outletBlocked`.) | `F-O2 ...` (2 tests): `manage_water_ops action:status` returns an outlet row with `outletBlocked: true` and `alerts` contains `waterops:outlet_blocked:<fieldId>`; the water alert's `enablingTool` is `manage_water_ops action:unblock`; `get_drainage_status` names `manage_water_ops action:unblock`. |
| F-O3 | Low | Implemented and verified (documentation aligned) | No source change. `lat.md/crops.md#Crop development` states "GDD accrues whenever the thermal gate is open (frost stops it); trafficability gates fieldwork and work windows rather than thermal accumulation", which matches `src/farmbench/engine/agronomy.ts` (`cropGdd` gates on `frost` only). The audit's quoted sentence is stale; F-07 of the mud-trafficability remediation already aligned the doc. | Source read: `lat.md/crops.md:57`, `agronomy.ts` `cropGdd` = `field.cropStand === undefined || frost ? 0 : quarterlyCropGdd(...)`. |
| F-O4 | Low | Implemented and verified | New seed-pinned regression in `tests/unit/engine/controlled-drainage-outlet-readiness.test.ts` (`F-O4 ...`). | Uses `createRun({ seed: 'scenario-farm-year' })` and the seeded day-107 storm via `settleFieldWeatherAndSoil`: controlled drain (1.76 mm) < free drain (3.00 mm), controlled leaching < free leaching, controlled trafficability gain (`0.10`) ≤ free (`0.25`), controlled `trafficable: false` vs free `true`; the undrained control returns identical soil water for both modes. |

### Intentional behaviour changes

- **Blocked outlet no longer compounds a controlled outlet's retention.** `effectiveDrainageCoefficientMmPerDay` returns the blocked 0.25 (aging to 0.10) throttle alone when `outletBlocked === true`, rather than multiplying in controlled retention as well (F-O1 negative scenario: "a blocked outlet must remain design × 0.25 independent of retention").
- **Wet-period release reaches the effective coefficient** when the caller supplies the soil water/field-capacity pair (F-O1); the existing drainable-share release in `tileDrainageForSoilWater` is unchanged.
- **NOT re-verified here (pre-existing base failures, out of scope):** `tests/unit/engine/controlled-drainage-remediation.test.ts` has one failing test, "shipped-seed storm wetness reaches the waterlogging band and retention costs yield", at `expect(controlled).toBeLessThan(free)`. It fails on `HEAD` because `DRAINED_WATERLOGGING_RELIEF_WFPS = 0.1` and `WATERLOGGING_PRE_DRAIN_ONSET_FRACTION = 0.85` make both factors 1.0 at wetness 0.885; `drainedWaterloggingFactor` and those constants are unchanged in the working tree. Also unrelated: 2 pre-existing failures in `tests/unit/engine/v3-owner-wave-fixes.test.ts` (information-domain opportunities, herd diagnostics).
