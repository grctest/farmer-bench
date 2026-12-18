# Stage 5 - Rest and resume

Persona: solo owner-operator, no employees. Seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon (no run executed).
Verdict: **Partially functional** (carry-over, weather resume, repair recovery and owner resume all exist; cancellation never books the published sunk cost, and the paused-owner hold is a real trap).

## Scope

Sleep/Night settlement, carry-over, `autoResumeDecision`, repair or weather recovery, and `activate_work_order`. Verify: orders survive a rest day when conditions permit; operator pauses do not auto-resume; stale orders cancel with honest sunk costs; the owner can resume without hiring.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `end_phase` sleep | `src/farmbench/tools/registry/clock.ts:15`, phase `*` | preview `sleep.wouldWakeNow`/`wakeTriggers` | dispatcher runs `advanceSleepDays` | every phase commits | sleep record in phase resolution | `sleep.wakeReason`, `reflectionsSkipped`, `clampedToDays` | Night settlement posts | `src/farmbench/runner/phase-advance.ts#advanceSleepDays` | source-verified |
| Exposed | `pause_work_order` | `src/farmbench/tools/registry/scheduler.ts:457`, order 13 | pause by kind | status `paused_weather`/`paused_operator`/`paused_zone_blocked` | scheduler re-checks | keeps machine; keeps operator only for operator pause | paused reason in result | none | `src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder` | source-verified |
| Exposed | `resume_work_order` | `scheduler.ts:1312`, order 45 | qualification + `autoResumeDecision` + rebind | status active | scheduler owns progress | clears pause stamp | decision in result | none | `src/farmbench/tools/registry/scheduler.ts:1312-1476` | source-verified |
| Exposed | `cancel_work_order` | `scheduler.ts:503`, order 14 | `cancelWorkOrder` | terminal cancel, releases bindings | - | cancelled status | notice | none | `src/farmbench/engine/scheduler/work-orders.ts#cancelWorkOrder` | source-verified |
| Exposed | `set_resume_conditions` | `scheduler.ts:1250` | `parseResumeConditions` | attaches closed-set gates | - | resumeConditions | rejection of unknown keys | none | `src/farmbench/engine/scheduler/carry-over.ts#parseResumeConditions` | source-verified |
| Exposed | `get_work_order_resume` / `get_night_resume_plan` | `scheduler.ts:1176` / `1481` | read-only decision previews | none | - | reads paused state | decision + enabling tool | none | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified |
| Executed | Night carry-over | Night scheduler pass | `carryOverOwnerPause`, `nightlyOperatorRelease`, `releaseStaleMachine`, TTL cancel, overdue bump/cancel | updates orders/notices | `createSchedulerSystem` | pause stamps persist across year via absolute days | notices `STALE_PAUSED_ORDER`, `OVERDUE_ORDER` | none | `src/farmbench/engine/scheduler/index.ts:2347-2456` | source-verified |
| Executed | weather/zone resume | `resumeWeatherPausedOrders` | re-validates window, machine, truck, skill, gates | active again | every tick | cleared `resumeAfterTick` | resume telemetry | none | `src/farmbench/engine/scheduler/index.ts:1694-1972` | source-verified |
| Executed | repair recovery | `repair_machine` | repair quote/downtime; `repairResumeWorkOrderIds` persisted on the job | machine back in service | `createMachinerySystem` completion pass resumes exactly that list | no stale resume list | `MACHINE_REPAIRED`/resume | repairs debit | `src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine` | source-verified |
| Effective | operator pause never auto-resumes | `autoResumeDecision` | returns `hold` for `paused_operator` unless `allowOperatorResume` | - | - | - | reason `operator pauses are never resumed automatically` | - | `src/farmbench/engine/scheduler/carry-over.ts:708-717` | source-verified |
| Effective | stale cancel | 21-day cap via `isPastAutoCancelThreshold` shared by Night and decision | cancel | terminal | - | - | notice | **sunkCostCents always 0** (F-08) | `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel` | source-verified |
| Recoverable | owner resumes without hiring | `resume_work_order` accepts `W-owner` | `operatorQualifiedForOperation` (owner fatigue/CDL only) | rebinds owner | scheduler | active | decision resume | none | `src/farmbench/engine/scheduler/index.ts:275-298` | source-verified |

## Full trace

1. **Rest day / sleep.** A multi-day sleep runs the normal phase cascade, so every simulated phase commits a snapshot and transcript. Reflection windows are suppressed and counted (`reflectionsSkipped`), critical alerts wake the sleep early, bankruptcy stops it, and the request is clamped to the horizon. Work orders persist untouched across the sleep except for Night passes (carry-over, settlement), which is exactly the "survive a rest day" behaviour: a paused order keeps its pause stamp and ages toward its TTL.
2. **Night settlement.** Each simulated Night runs the finance composer (lifecycle, structure wear, insurance, payroll, tax, obligations, transfers, compliance, lending) and the scheduler carry pass. A rest day with < 0.5 owner hours advances wellbeing as a rest day. Cash, debt and NAV post once per obligation; invariant checks run at the night close.
3. **Carry-over.** Paused orders are aged on absolute days (cross-year safe). At 21 days they auto-cancel with a notice. Machines are released after 5 days (`MACHINE_HOLD_DAYS`), operators are released every Night (`nightlyOperatorRelease`), and overdue orders get at most 7 priority bumps then cancel at 21 overdue days. This is bounded and honest: no paused order can linger forever.
4. **Resume decision.** `autoResumeDecision` is ordered: past-cap/closed window -> cancel; smoke/lightning/trafficability -> hold with enabling tool and optional `resumeAfterTick`; plow obligation -> hold; operator pause -> hold; missing gates -> hold; unmet gates -> hold; no operator -> hold; else resume.
5. **Weather recovery.** At the start of each scheduler tick `resumeWeatherPausedOrders` re-checks the window, machine capability, truck slots and qualifications, then rebinds a free operator. A paused order therefore survives weather when conditions permit.
6. **Repair recovery.** A breakdown pause persists `repairResumeWorkOrderIds` on the repair job; completing the repair resumes exactly that list (never a stale list from a previous job). Orders that cannot resume fall back to the scheduler's machine-breakdown recovery.
7. **Owner resume without hiring.** `resume_work_order` with `operatorId: W-owner` re-checks owner fatigue/CDL through `operatorQualifiedForOperation`, re-validates the gates, verifies the machine is serviceable/claimed-free/capable, and rebinds the owner. It does **not** re-check the 12 h owner band (F-05). No hire is required.
8. **Sunk cost (F-08).** Both cancel branches of `autoResumeDecision` return `sunkCostCents: 0` (`carry-over.ts:662,697`). `applyResumeCancel` posts a `losses`/`cash` entry only when the value is > 0, so the branch is dead and the result field always reports 0. The lat.md stage expectation "stale orders cancel with honest sunk costs" is therefore not met by current code; the prior audit's `sunkCostPerAcre` symbol no longer exists, but the effect it described is still absent.
9. **Owner pause trap.** While an operator pause is bound, the owner cannot activate another order (`OPERATOR_BUSY`) and dispatch has no free crew slot; the paused order also accrues wellbeing hours. Resolving it (resume or cancel) is the only in-day recovery (F-06). The Night release makes it day-scoped.

## Defects and notes

- **F-08 (Medium):** cancellation never books sunk cost; `sunkCostCents` is hardcoded 0.
- **F-06 (Medium):** paused operator order holds the only owner slot.
- **F-05 (Medium):** `resume_work_order` bypasses the owner 12 h gate.
- **F-13 (Low):** sleep clamp floor-1 edge and `wake_in_days=1` semantics.
- **Positive:** bounded TTLs, absolute-day ageing, shared threshold comparator, operator pauses never auto-resumed, repair resume list rewritten per job, owner can resume without hiring.

## Residual risk

- The Night passes and resume flows were read, not executed. The interaction of a rest day with a specific paused order is source-traced, not observed.
