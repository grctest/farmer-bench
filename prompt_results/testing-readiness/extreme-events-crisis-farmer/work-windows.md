# Work windows

Smoke/lightning flags are computed and observable, but they do not gate field work.

- **S** `src/farmbench/engine/work-windows.ts#workWindowForDay` (`:50`) produces `smokeIndex`, `lightningWindow` and `restartDelayHours`; `#enableWorkWindows(state, seed)` (`:83`) now accepts the run seed — the earlier "literal 'farmbench' seed" sub-claim is **STALE**. `#assessWorkWindow` (`:122`) returns spray/harvest/outdoor assessments with codes and enabling tools.
- **S** grep over `src/` finds `assessWorkWindow` callers only in `observe-views.ts:309,1435,1911` and `observability.ts:138,2154,2508`, plus its own module; no spray/harvest tool or scheduler caller. Finding EF-2 (High): the prompt's "work-window flags gate field work" is unimplemented. **Fix:** call `assessWorkWindow` in `tools/registry/field-work.ts` creation paths and `engine/scheduler/index.ts#runScheduler`, returning `WORK_WINDOW_CLOSED` with an `activate_work_order` resume path for closed windows.
- **R** opening seed-1 `assessWorkWindow(state, true)` → spray/harvest/outdoor all `open`, `code:'OK'`, `enablingTool:'manage_work_windows'`; no closed-window gating was probed.
- **S** `lat.md/weather.md#Work windows` documents the status vocabulary; no constant changed during this audit.

Verdict: work windows are advisory observability, not a hard field-work gate.
