# Stage 3 — Work windows

Question: do fit conditions gate the available work window?

## What works

- **source-verified** `src/farmbench/engine/work-windows.ts#assessWorkWindow` combines smoke,
  lightning and field trafficability into spray/harvest/outdoor verdicts with canonical
  codes (`LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`, `OK`), and
  `workWindowGate` returns the cached day plus restart delay so an order owner can refuse
  with an actionable reason.
- **source-verified** harvest is assessed separately from spray, and the trafficability block
  names `install_tile` as its enabling tool while other blocks name `manage_work_windows`
  (`work-windows.ts:249`).
- **source-verified** `workWindowOperationForOrder` (`work-windows.ts`, new symbol) maps an
  order to its assessed operation.

## Gaps

- **source-verified** only spray and harvest operations map to a window verdict; tillage,
  planting, fertilizing and hauling are not gated by `assessWorkWindow` at all. The prompt's
  "[High] `createWorkOrder` still maps only spray/harvest" is confirmed.
- The window is cached at Night for the upcoming day; an intra-day soil change is not
  re-assessed.

## Fix

- `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`: cover every soil-
  contacting operation (plant, till, fertilize, haul) with the outdoor/trafficability verdict.
