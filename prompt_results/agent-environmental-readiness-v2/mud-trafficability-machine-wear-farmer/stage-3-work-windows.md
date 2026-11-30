# Stage 3 — Work windows (trafficability farmer)

Verdict: **Partially fixed** — harvest/outdoor now close; spray does not (`F-03`).

## What works

- **[S]** `work-windows.ts#assessWorkWindow:124-202` now emits `TRAFFICABILITY` for the `harvest` (`:156-182`) and `outdoor` (`:143-149,183-200`) verdicts, with `enablingTool: 'install_tile'`, and `field-work.ts#closedWindowBlock:148-173` passes field trafficability into it.
- **[R]** With `trafficable = false`, a probe returned `harvest` and `outdoor` as `closed / TRAFFICABILITY`, confirming the fix is live.

## What is broken / missing for an AI agent

- **[S]/[R]** `F-03`: `sprayCode` (`:138-142`) and `sprayAssessment` (`:150-155`) ignore the `trafficable` argument; the same probe returned `spray: open / OK` on an untrafficable field. The public field-work tool therefore will not refuse a spray pass on saturated ground through the window gate.
- **[S]** `lat.md/weather.md#Work windows` claims all three verdicts respect trafficability — stale for spray.

## Fix

Fold `!trafficable` into the spray verdict and reasons; update the doc claim.

## Evidence

[S] `src/farmbench/engine/work-windows.ts:124-202`, `src/farmbench/tools/registry/field-work.ts:148-173`, `lat.md/weather.md#Work windows`. [R] Node TS-strip probe of `assessWorkWindow(state, false)`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partially fixed (`F-03`)** against current source: stage 'Work windows'. Governing symbols re-verified in `src/`: `workWindowOperationForOrder`, `COLD_WEAR_MULTIPLIER`, `coverFractionForField`. Leading caveat: [High] `createWorkOrder` still maps only spray/harvest and the scheduler gates on the cached boolean.
