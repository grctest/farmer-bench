# Stage 2 — Window computation

**Question:** is the work window a real consolidated verdict per day from weather flags, not a static label?

## Source-verified mechanics

- `workWindowForDay(seed, yearIndex, day)` (`src/farmbench/engine/work-windows.ts:50-77`) draws smoke as `round(uniform(seed, 'weather.ops', day, coordinate, 0) * 100)` on the isolated `weather.ops` stream, where `coordinate = rngPhaseCoordinate(yearIndex, 'work-window', 'day', String(day))`.
- Lightning is `bernoulli(LIGHTNING_BASE_PROBABILITY * (day >= 120 && day <= 260 ? 2 : 0.4), ...)`, with `LIGHTNING_BASE_PROBABILITY = 0.06` (`work-windows.ts:16,62-69`); `restartDelayHours` is 2 on a lightning day, else 0.
- `assessWorkWindow` (`work-windows.ts:122-176`) combines smoke bands (`>= SMOKE_RESTRICT_INDEX` 55 → closed; `>= 35` → marginal), the lightning boolean, and a `trafficable` argument into a `Record<'spray'|'harvest'|'outdoor', WindowAssessment>`.
- Canonical codes are `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`, `OK`; each carries `status`, `reasons`, `enablingTool` (`manage_work_windows`, or `install_tile` for a trafficability block). All four codes are in the registered tool-code vocabulary (`src/farmbench/tools/tool-codes.ts:240,319,394,746,750`).
- `observedWorkWindow` (`work-windows.ts:211-218`) exposes the cached smoke/lightning/restart values to scheduler reads.

## Verification of prompt-cited symbols

All cited symbols exist in `work-windows.ts` exactly as named: `workWindowForDay` (:50), `advanceWorkWindowNight` (:104), `assessWorkWindow` (:122), `workWindowAlerts` (:221), `SMOKE_RESTRICT_INDEX` (:14), `LIGHTNING_BASE_PROBABILITY` (:16). **No stale symbol in this stage.**

## Gaps / broken

- `assessWorkWindow` assigns `spray` and `harvest` the **same object** (`work-windows.ts:155-156`); neither leg consults `trafficable`. A frozen or saturated field therefore reports an open spray/harvest window while `outdoor` reports `TRAFFICABILITY`. Other soil/order gates may still block, but the *consolidated window verdict* is internally inconsistent.

**Verdict:** works as a real seeded per-day verdict; internal inconsistency on the spray/harvest trafficability leg. **Runtime-probed: none.**
