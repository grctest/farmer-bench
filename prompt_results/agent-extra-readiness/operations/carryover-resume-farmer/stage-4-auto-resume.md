# Stage 4: Auto resume

Does `autoResumeDecision` resume only when conditions and bounds allow?

**Verdict: Functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `autoResumeDecision(order, context)` (`carry-over.ts:640-749`) |
| Registration/availability | exported; callers `scheduler/index.ts:1646` (weather resume), `:1750` (repaired-machine resume), `:2272` (Night plan); `tools/registry/scheduler.ts:392` (activate), `:1207` (resume check), `:1370` (resume), plus `autoResumePlan` (`:1472`) |
| Handler | decision order: 21-day cap → work-window smoke/lightning/trafficability hold → closed window cancel → plow hold → operator-pause hold → missing observed hold → unmet gates hold → no operator hold → resume (`:660-748`) |
| Engine mutation | none (returns a decision); `applyResumeDecisionPlan` (`scheduler/index.ts:2010-2067`) and `applyResumeCancel` (`carry-over.ts:759-805`) apply it |
| Scheduler/Night caller | Night plan plus per-tick weather resume |
| Persisted state/invariants | cancellation books sunk cost to `losses`/`cash`; resume rebinds operator |
| Observation/alert | `WEATHER_WINDOW_CLOSED` notice on cancel (`:790-803`); hold codes returned to tools |
| Ledger/NAV | `applyResumeCancel` posts ledger entries only when `sunkCostCents > 0` |
| Source symbol | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Evidence class | source-verified |

The documented ordering is implemented. Operator pauses are never auto-resumed without `allowOperatorResume`. One nuance: `scheduler/index.ts:1750` is the repaired-machine recovery path for `paused_operator`, which is a separate intentional resume, not the generic auto-resume.
