# Stage 6 — Carry-over and resume

**Current state: works, with two small drifts (S4 residual, N4).**

Night carry-over rebuilds from `working`, so automation effects and notices survive (`src/farmbench/engine/scheduler/index.ts:980-1004,1009,1015,1084`) — v3 S3 FIXED. Resume is now genuinely effectful: the night block computes `resumePlan = autoResumePlan(...)` with real window/operator/observed conditions (`:1407-1421`) and applies it via `applyResumeDecisionPlan` (`:1422-1427`), which calls `resumeWorkOrder`; `set_resume_conditions`, `get_work_order_resume` and `resume_work_order` are public tools (`src/farmbench/tools/registry/scheduler.ts`). The v3 "telemetry-only" finding is closed.

**Remaining drifts.** (1) `autoResumeDecision` uses `daysPaused > AUTO_CANCEL_PAUSED_DAYS` (`src/farmbench/engine/scheduler/carry-over.ts:420`) while the night stale-cancel uses `>=` (`scheduler/index.ts:1315-1317`). (2) `pause_work_order` on a `proposed` order still surfaces a harness-classified transition error (`N4`); no `INVALID_TRANSITION` domain code was added. **Fixed since v4's first pass:** `sunkCostCents` is now derived in `carry-over.ts:410,486-489` and posted at `scheduler/index.ts:1222`, so cancel no longer posts nothing.

**Exact fix.** Unify the comparator and return a registered domain rejection for illegal pause transitions; keep the sunk-cost posting regression. Source-verified, runtime not re-probed.
