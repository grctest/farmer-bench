# 15 Stage 6 — Carry-over
Source-only; seed 1 frame, 365 d, runtime not re-probed.

| Tool/helper | Registration/caller | Semantics (source) | Symbol | Verdict |
|---|---|---|---|---|
| `set_resume_conditions` | scheduler.ts:1214 | `setResumeConditions` carry-over.ts:207 persists conditions on the order | `setResumeConditions` | pass |
| `resume_work_order` | scheduler.ts:1276 | manual resume path re-validates via same decision helper | `resume_work_order` | pass |
| `get_work_order_resume` | scheduler.ts:1140 | read of resume state/conditions | `get_work_order_resume` | pass |
| `autoResumeDecision` | carry-over.ts:640; live Night callers scheduler/index.ts:1581,1685 (grep) | throws for non-paused :644-646; **cancel** past AUTO_CANCEL_PAUSED_DAYS cap for pausable kinds with sunk cost :660-670; **hold** on work-window codes (smoke/lightning/trafficability) with enablingTool+restartDelay :677-697; **cancel** when agronomic window closed :698-705; operator-paused orders **never** auto-resume :714-723; resumeConditions require observed state else hold :724-740; no operator → hold NO_OPERATOR :741-747; else resume :748 | `autoResumeDecision` | pass (read in full :640-749) |
| `advance_one_day` | labor.ts:888 (dispatcher-owned per lat tool-catalog:47) | multi-day advance clamped to attempt horizon by dispatcher (`invokeToolCore`, lat tool-plumbing:57) | `advance_one_day` | pass (source/lat) |
| Night automation after pivot | scheduler system in canonical set (tick.ts:37) runs every tick regardless of enterprise mix | paused orders from the *old* strategy keep being re-validated each tick: they auto-resume if conditions met, hold with a named code, or cancel past cap/window-close — they do not silently vanish, and operator pauses (`paused_operator`) are never auto-resumed, so a deliberate pivot-hold survives Night | `runScheduler` scheduler/index.ts:1581/1685 call sites | pass |
| Old enterprise costs after pivot | livestock/apiary/aquaculture ticks are state-presence driven (stage 3) | remaining herds/colonies/ponds keep incurring their normal Night costs until sold/retired — correct persistence, but see F15-02: `retire_enterprise livestock` stops herd costs while orphaning lots, the asymmetric case | stage 3 symbols | pass except F15-02 |
| Idempotency after phase change | dispatcher content-addressed idempotency (prompt-cited `invokeTool` dispatcher.ts) | line-level Not verifiable in budget; no contrary evidence (handlers return input state on rejection throughout traced files) | `invokeTool` | Not verifiable |

Late-start invariant documented in carry-over.ts:632-638: lateness scar flows through persisted `plantingFitness`, single-priced — a resumed-after-pivot planting order carries its scar across the pivot correctly.
