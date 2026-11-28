# Stage 6 — Recovery

**Verdict: works.** The burst is a real physical lock with a real clearing action; the system is not broken for the season. **[source-verified]**

**Design intent.** `lat.md/land-water.md#Irrigation hazards and frost`: irrigation is refused with `PIPE_BURST_ACTIVE` until `repair_burst_pipe` clears the stamp and posts the outcome-derived cost.

**Current source trace.**
- `water-rights.ts#burstActive` (753-761) compares `absoluteDay(yearIndex, day)` to `field.burstUntilDay`; `#pipeBurstIrrigationGate` (795-809) returns `{blocked:true, code:'PIPE_BURST_ACTIVE', data:{fieldId, burstUntilDay, enablingTool:'repair_burst_pipe'}}` while active.
- Enforcement: `checkIrrigationFeasibility` (~373) refuses with the gate code before any permit/soil/energy write; `applyIrrigationCompletion` (~1094) emits `NOTICE-PIPE-BURST-GATE-...` and books no water/energy while blocked.
- `#repair_burst_pipe` (542-636) calls `#clearBurstFromField` (769-776) which removes both `burstUntilDay` and `burstCostPosted`; after that the gate opens and irrigation works again.

**Runtime probe.** `applyBurstToField` stamps `burstUntilDay:321`; `burstActive` at day 300 → true, at day 321 → false; `clearBurstFromField` removes the stamp. **[runtime-probed]**

**What works / gaps.** Lock, enabling tool and clearing are fully wired. Gap: `repair_burst_pipe` also accepts a merely *stamped but expired* system and can charge the 65,000-cent bill even when the lock has lapsed and no service is received; its result data omits `burstUntilDay`/days remaining. **[source-verified]**

**Fix (Low).** Include `burstUntilDay` and `daysRemaining` in the `repair_burst_pipe` success/refusal data so the agent can choose to wait out an expired lock.
