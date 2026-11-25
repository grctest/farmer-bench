# Stage 1 — Orientation

**Prompt requirement:** can the agent see smoke days, work-window flags and any forage restriction at the hives via `get_apiary_quality` and alerts?

## What works

- `assessWorkWindow` plus the cached seam are published in `buildObservation`: a `workWindow` slice with `smokeIndex`, `lightningWindow`, and spray/harvest/outdoor statuses and codes (`src/farmbench/engine/observe-views.ts:985-1042`). `workWindowAlerts` emits `workwindow:smoke` and `workwindow:lightning` with an enabling tool (`work-windows.ts:203-239`), and those alerts are merged into observation (`:1782`).
- `manage_work_windows` is a registered read/enable tool (`src/farmbench/tools/registry/work-windows.ts`) and `enableWorkWindows` seeds the seam from the run seed (`:83-97`).
- Apiary-side perception is live: `apiaryAlerts` emits `apiary:smoke` when `smokeTaintPct >= SMOKE_TAINT_ONSET_INDEX`, naming cool/clean storage (`src/farmbench/engine/bees.ts:646-654`), and `ApiaryObservation` exposes `smokeTaintPct` and `storedGrade` (`observe.ts:264-293`; `observe-views.ts:1464-1466,1473-1475`).
- Design intent [[lat.md/weather#Work windows]] (consolidated read, default-enabled seam) is accurate.

## What is broken / missing for an AI agent

- **`get_apiary_quality` omits `smokeTaintPct` and `storedGrade`** (`src/farmbench/tools/registry/foundation.ts:536-586`) even though `buildObservation` has them. The prompt's named orientation tool cannot see taint until grading fails; an agent must fall back to the raw observation slice.
- There is no single "smoke at the hives" read combining today's `smokeIndex`, the forage multiplier and the colony's accumulated taint; the agent must join `workWindow` and `apiary` slices itself.
- The `apiary:smoke` alert suggests "cool, clean storage protects grade", but the storage tool cannot reduce taint (stage 4), so the enabling advice is misleading.

## How to fix

1. Add `smokeTaintPct`, `storedGrade`, `forageIndex` and `smokeIndex` to `apiaryQuality()` (`foundation.ts:540-585`).
2. Change the `apiary:smoke` alert message to describe the actual consequence (grade downgrade) and any real mitigating action once one exists.
3. Add a `get_smoke_impact` read joining work-window flags and per-colony taint/grade.
