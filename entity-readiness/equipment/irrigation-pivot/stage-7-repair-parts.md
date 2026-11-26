# Stage 7 — Repair and parts

**Stage verdict: Fully functional (generic repair) / Not functional (burst-pipe repair seam).** `repair_machine` quotes and settles through engine authorities with downtime, parts delay, express/yard splits and NAV debits; the burst-pipe repair tool is live but the physical burst stamp it clears is never written by the missed-winterisation Night path [S].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| `repairQuoteCents`, `repairNetNavCents` live | source-verified | `machinery.ts:585-597,634-642`; `tools/registry/machinery-repair.ts#repair_machine:181-190,277-281` | Pass |
| Downtime 2/4 days + parts 0 in stock / 5 peak / 2 otherwise, −1 express, −1 yard, floor 1 | source-verified | `machinery.ts#repairDowntimeDays:554-582`, `#repairPartsDelayDays:540-546`, `#isPeakRepairSeason:549-551` | Pass |
| Express 1.5×; yard half cash quote + spare-parts lot + worker skill ≥0.5 for 4 crew-hours | source-verified | `machinery.ts#REPAIR_EXPRESS_MULTIPLIER:537`; `machinery-repair.ts:24-25,108-116,119-157,193-216` | Pass |
| NAV debits true cost once | source-verified | `machinery-repair.ts:236-262` (single `applyEffects` posting), `repairNetNavCents` reported `:277-281` | Pass |
| Burst pipe from missed winterisation is a repairable, persisted consequence | source-verified | `repair_burst_pipe` tool (`infrastructure.ts:366-448`) clears `burstUntilDay`; but `water-rights.ts#applyBurstToField:650-659` has **no callers**, so Night never stamps it | **Fail (IP-02)** |

## Full trace

- **Public tool/action + schema.** `repair_machine` (`machinery`, `repair`, `M/A/E`, order 46, `tools/registry/machinery-repair.ts:29-39`); schema `#tools.repair_machine` admits `machineId`, `conditionGain`, `express`, `vendor`, `workerId`; `repair_burst_pipe` (`operations`, `M/A/E`, `infrastructure.ts:366-375`), schema `#tools.repair_burst_pipe` (`fieldId`).
- **Registration/availability.** `repairToolEntries` spread once at `registry/machinery.ts:635`; repair-burst tool once in operations group; unique names enforced.
- **Handler.** `repair_machine`: machine lookup, `conditionGain` validation (`:52-71`), vendor/operator skill gate (`:72-116`), yard parts consumption (`:119-157`), downtime and quote (`:162-199`), yard labour (`:200-216`), repaired machine with `outOfService:true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus` (`:217-235`), single ledger post (`:236-262`). `repair_burst_pipe`: field lookup, `burstActive`/stamp check (`:376-392`), engine cost (`:393-400`), ledger (`:408-424`), `clearBurstFromField` (`:425-438`).
- **Engine mutation.** `machine.condition`, `resaleValueCents` (via `repairMachine`/`withRecomputedResale`), `outOfService`, `readyTick`, `inventory` spare-parts decrement, `labour` fatigue/pay, ledger.
- **Scheduler/Night caller.** `completeReadyRepairs` (`machinery-system.ts:493-533`) clears `outOfService` when `readyTick <= clock.ticks`; `runScheduledMaintenance` uses the same quote helpers (`:1151-1164`). No Night caller writes `burstUntilDay`.
- **Persisted state + invariants.** `repairTimeDays`, `repairVendor`, `partsStatus`, `readyTick`, `workshopJobId` (`land-state.ts:52-64,63-64`); `field.burstUntilDay` (`field-state.ts:210`) has no writer; `assertStateInvariants` checks non-negative money only.
- **Observation/alert.** `MACHINE_BREAKDOWN` → `repair_machine` (`observe-alerts.ts:1499`); `get_winterisation_status` exposes `burstActive`/`burstUntilDay` and `enablingTool: repair_burst_pipe|winterise_irrigation` (`infrastructure.ts:309-360`); overdue winterisation alert (`observe-alerts.ts:814-831`).
- **Ledger/NAV settlement.** `repairs` debit / `cash` credit (+ `inventory` credit for yard parts) once (`machinery-repair.ts:236-262`); burst repair posts `repairs`/`cash` once (`infrastructure.ts:408-424`) and Night also charges a burst bill via `settleAgronomyCharges` (`agronomy-charges.ts:24-53`) — note **two distinct burst money paths** with the same cost authority.
- **Exact source symbols.** `engine/machinery.ts#repairDowntimeDays#repairPartsDelayDays#repairQuoteCents#dealerRepairQuoteCents#repairNetNavCents#readyTickAfterDays#REPAIR_EXPRESS_MULTIPLIER`; `tools/registry/machinery-repair.ts#repairToolEntries#repair_machine`; `tools/registry/infrastructure.ts#repair_burst_pipe#get_winterisation_status`; `engine/water-rights.ts#applyBurstToField#burstActive#clearBurstFromField`.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective Pass (generic) / **Fail (burst)** · Observable Pass (status tool) · Settled Pass · Repeatable Pass.

## Finding links

`IP-02` (dead burst stamp), plus `IP-06` (two winterisation money paths). All **source-verified**.
