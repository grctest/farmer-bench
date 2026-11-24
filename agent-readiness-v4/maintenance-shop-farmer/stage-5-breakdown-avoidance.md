# Stage 5 — Breakdown avoidance (v4)

## Intended behavior

`prompts/45` §3.5 requires wear accumulation, breakdown hazard rolls, grounding during repairs, and cold-start risk to be real and responsive to maintenance.

## Current state

**Works.** Machine wear and hazard are live in `src/farmbench/engine/machinery-system.ts:151-206`, and an open shop job now grounds the machine via `outOfService`/`readyTick` (`src/farmbench/engine/shop.ts:293-305`), so downtime is no longer cosmetic (probe-confirmed). **MSH-09 FIXED:** `coldStartFailureRisk` (`src/farmbench/engine/machinery.ts:815`) is now called in the hazard path (`machinery-system.ts:179,1060`) and displayed by `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:34,270`); winter diesel meaningfully changes published risk.

**Broken/missing.** Service jobs now clear the neglect uplift (`shop.ts:345-349`), but pure repairs still leave service due — mitigated by the new `shop:service-due` alert (`shop.ts:398-407`) that lacks an `enablingTool` in `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:1034-1048`, MSH-05 residual). Odometer accumulation remains `realism_v1`-only (MSH-07 residual). Source-verified, runtime hazard probe not re-run in v4.

## Fix

Map shop service-due alerts to `schedule_maintenance`; make odometer opt-in in standard.

## Verdict

Breakdown avoidance is now mechanically connected to shop actions; alert wiring and realism-only odometer are the residuals.
