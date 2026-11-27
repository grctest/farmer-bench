# Stage 6 — Recovery

**Verdict: Works.** The burst is a real physical lock with a real clearing action; the system is not broken for the season.

**Design intent.** `lat.md/land-water.md#Irrigation hazards and frost`: "irrigation is refused with `PIPE_BURST_ACTIVE` until `repair_burst_pipe` clears the stamp and posts the outcome-derived cost."

**Source-verified trace (S).**
- `water-rights.ts#burstActive` (`:753-761`) compares `absoluteDay(yearIndex, day)` to `field.burstUntilDay`; `#pipeBurstIrrigationGate` (`:795-809`) returns `{blocked:true, code:'PIPE_BURST_ACTIVE', data:{fieldId, burstUntilDay, enablingTool:'repair_burst_pipe'}}` while active.
- Enforcement points: `checkIrrigationFeasibility` (`water-rights.ts:373-388`) refuses with the gate code and reason before any permit/soil/energy write; `applyIrrigationCompletion` (`water-rights.ts:1094-1109`) emits a `NOTICE-PIPE-BURST-GATE-...` and books no water/energy while blocked.
- `repair_burst_pipe` (`registry/infrastructure.ts:542-636`) calls `clearBurstFromField` (`water-rights.ts:769-776`) which removes both `burstUntilDay` and `burstCostPosted`; after that the gate opens and irrigation works again. It refuses `NO_IRRIGATION_NEEDED` only when neither active nor stamped.

**Runtime probe (R).** `applyBurstToField(f,{failed:true,burstUntilDay:321,...})` → `{id:'F1',acres:100,burstUntilDay:321}`; `burstActive` at day 300 → true, at day 321 → false; `clearBurstFromField` → `{id:'F1',acres:100}`.

**What works / gaps.** Lock, enabling tool and clearing are fully wired. Gap: `repair_burst_pipe` also accepts a merely *stamped but expired* system (`!active && stamped`) and charges again in that branch if `burstCostPosted` was cleared — intended for a previously un-repaired stamp, but an agent that waits out the 21 days and then repairs pays the 65,000-cent bill with no service received. Document `burstUntilDay` in the tool result so an agent can choose to wait.

**Fix.** Include `burstUntilDay` and `daysRemaining` in the `repair_burst_pipe` success/refusal data (`tools/registry/infrastructure.ts#repair_burst_pipe`) so the agent can decide to wait out an already-expired lock (Low).
