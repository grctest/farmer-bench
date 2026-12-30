# 7. Repair and parts

## Scope

Verify `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` give 2
or 4 days of downtime plus parts delay of 0 in stock, 5 at peak and 2
otherwise, express at 1.5× and yard repair at half cash only with skill ≥ 0.5
and 4 crew-hours. Check a rejected repair debits nothing, that a cultivator
under repair cannot till, and that the quote and condition change post once
through the ledger.

## Verdict

**Fully functional** — quote, downtime, parts delay, express, yard skill gate,
once-keyed settlement, and out-of-service blocking all hold.

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Repair entry point | `repair_machine {machineId, conditionGain?, vendor?, workerId?, express?}` | domain `machinery`, phase `M/A/E`; single registration | `repairToolEntries` → returns `UNKNOWN_MACHINE` / `VALIDATION_ERROR` / `MACHINE_AT_FULL_CONDITION` / `REPAIR_ALREADY_PENDING` before any write | refusal returns the input state unchanged | response codes are specific and non-destructive | none on refusal | `src/farmbench/tools/registry/machinery-repair.ts:49-200` | `source-verified` |
| Quote authority | same | — | `machineRepairQuote({machine, conditionGain, express, partsInStock, peakSeason, vendor, partsCents})` = `repairQuoteCents` (1.5× for express) at the condition gain, floored at the restored NAV via `repairValueGainCents`; yard halves the cash labour/parts | quote returned to the agent; same record priced into the ledger | response includes `repairQuote` and `repairTimeDays` | one `repairs`/`cash` post | `src/farmbench/engine/machinery.ts:1090-1130`, `:1191-1260` | `source-verified` |
| Downtime | same | — | `repairDowntimeDays` base 2 or 4 days + `repairPartsDelayDays` 0 in stock / 5 peak / 2 otherwise; express saves one day; yard one day shorter when parts stocked | machine `outOfService: true`, `readyTick = readyTickAfterDays(ticks, days)`, `repairTimeDays`; `repairResumeWorkOrderIds` persisted | status publishes `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus` | none until the job is booked | `src/farmbench/engine/machinery.ts:1045-1085`; `src/farmbench/tools/registry/machinery-repair.ts:320-360` | `source-verified` |
| Yard skill gate | `repair_machine {vendor:'yard', workerId?}` | `M/A/E` | a named hand with `skill < 0.5` → `INSUFFICIENT_SKILL`; a named hand that is unemployed/injured/ill/fatigued ≥ 90 → `OPERATOR_EXHAUSTED`; a yard repair needs a stocked `spare-parts` lot (`PARTS_UNAVAILABLE`) | refusal returns state unchanged (committed test FC-10) | reason names the worker / missing parts | none | `src/farmbench/tools/registry/machinery-repair.ts:150-290` | `source-verified`; committed test FC-10 |
| Crew labour | same | `vendor === 'yard'` | `REPAIR_YARD_LABOUR_HOURS = 4`; a hired hand accrues 4 h through `updateWorkerDay` (overtime at 1.5×), the owner consumes owner hours; the owner bypasses the skill floor | worker `hoursWorked`, fatigue/pay persisted | response reports labour hours | pay accrues through the labour path (no separate cash line) | `src/farmbench/tools/registry/machinery-repair.ts:33` (and `:340-420`) | `source-verified` |
| Once-only settlement | same | — | `settlementKey = repairLedgerOnceKey(machineId, '<workshopJobId>:<condition>:<gain>')`; `hasLedgerOnceKey` short-circuits a replay with `ALREADY_SETTLED`; `postOnceKeyedLedgerEntry` posts the single `repairs` debit / `cash` credit | condition write via `withRecomputedResale`; repair `condition` and quote posted exactly once | `ALREADY_SETTLED` on replay | one ledger post per job; NAV gain equals the charged basis | `src/farmbench/tools/registry/machinery-repair.ts:300-420`; `src/farmbench/engine/ledger.ts:150+`; `repairMachine` `src/farmbench/engine/machinery.ts:453-490` | `source-verified` |
| Blocked while under repair | `activate_work_order` / scheduler | active/paused order | `outOfService === true` (or `condition <= 0`) → `MACHINE_OUT_OF_SERVICE` at activation; on completion the repair resumes only the captured order ids | order stays paused / cannot bind; `repairResumeWorkOrderIds` restores exactly the paused set | `MACHINE_BREAKDOWN` / `MACHINE_GROUNDED` notices point to `repair_machine` | none | `src/farmbench/engine/scheduler/machine-capability.ts:143-151`; `src/farmbench/engine/machinery.ts` (`pausedWorkOrderIdsForMachine`) | `source-verified` |
| Pre-repair observability | `get_machinery_status` | any phase | reports `grounded`, `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `repairResumeWorkOrderIds` | persisted job fields | agent can see downtime and the resume list before booking | n/a | `src/farmbench/tools/registry/machinery.ts:645-800` | `source-verified` |

## Trace

1. A broken or grounded cultivator refuses `activate_work_order` with
   `MACHINE_OUT_OF_SERVICE` and `reason: 'grounded_until_serviced'`.
2. `repair_machine { machineId, conditionGain: 20 }` prices the job through
   `machineRepairQuote` (dealer queue + parts delay), debits the quote once and
   sets `outOfService`/`readyTick`. The condition write recomputes resale/NAV.
3. A yard repair additionally needs a stocked `spare-parts` lot and a hand
   with skill ≥ 0.5 (or the owner). A low-skill worker is refused with
   `INSUFFICIENT_SKILL` and no mutation.
4. Replaying the same repair against the same condition/gain returns
   `ALREADY_SETTLED` (no second cash post). A repair already pending returns
   `REPAIR_ALREADY_PENDING`.
5. On the ready tick the machine returns to service and the captured paused
   orders can be resumed.

## Gaps

None for this stage.

## Evidence classes

- `source-verified`: tool, quotes, downtime, parts, skill gate, ledger once-key,
  out-of-service binding.
- `committed-artifact`: FC-10.
- `runtime-probed`: none.

