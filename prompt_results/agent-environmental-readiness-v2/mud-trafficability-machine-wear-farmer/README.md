# Mud-trafficability machine-wear farmer — agent readiness (renewed analysis, 2026-11-30 current-source trace)

Verdict: **F-03 is partially resolved — harvest windows close on trafficability and the frozen Night pause consults soil truth. 5 findings remain (1 High, 3 Medium, 1 Low): `workWindowOperationForOrder` maps only spray/harvest/outdoor, scheduler gates on cached boolean, fuel burn without internal weather term, doc/override mismatches.**

Scope: saturated/frozen soil blocking fieldwork, work-window gating, scheduler refusal/reschedule, and weather-driven wear/fuel. Fixed seed, public tools, no live provider.

Evidence key: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## Design intent (docs read this pass)

- `lat.md/crops.md` — soil moisture/trafficability; `lat.md/machinery-labor.md#Machinery wear`, `#Fuel and logistics` — wear and fuel; `lat.md/season-workflows.md` — work windows; `lat.md/weather.md#Work windows` — smoke/lightning/trafficability verdicts; `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.

## Stage index

| # | Stage | Verdict | Doc |
|---|-------|---------|-----|
| 1 | Orientation | Works | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Trafficability | Reason-specific block exists (`F-02`) | [stage-2-trafficability.md](stage-2-trafficability.md) |
| 3 | Work windows | Partially fixed (`F-03`) | [stage-3-work-windows.md](stage-3-work-windows.md) |
| 4 | Scheduling | Cached-boolean gate (`F-02`) | [stage-4-scheduling.md](stage-4-scheduling.md) |
| 5 | Wear and fuel | Real but external uplift (`F-04`) | [stage-5-wear-and-fuel.md](stage-5-wear-and-fuel.md) |
| 6 | Consequence | Works | [stage-6-consequence.md](stage-6-consequence.md) |
| 7 | Profit | Unproven (`F-01`) | [stage-7-profit.md](stage-7-profit.md) |

## Headline findings

1. **High `F-01`** — committed trafficability lens is a 1-day compaction/condition proxy.
2. **Medium `F-02`** — scheduler gates on persisted `field.trafficable`, not live `soilTrafficabilityReason`.
3. **Medium `F-03` (partial fix)** — harvest and outdoor now close on trafficability, but spray still does not; docs claim all three.

Full list and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Now fixed / no longer reproducing this pass

- **Prior `F-03` is partially resolved:** `assessWorkWindow` now applies trafficability to `harvest` and `outdoor` verdicts (`work-windows.ts:156-200`). The "no verdict respects trafficability" claim no longer reproduces; the remaining gap is spray-only, recorded as the revised `F-03`.
