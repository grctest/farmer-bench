# 08 — Repair and parts

**Verdict: Fully functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Quote prices parts at 0 / 5 / 2 days | `repairPartsDelayDays(partsInStock, peakSeason)` (`repairPartsDelayDays`) | source-verified | PASS — 0 stocked; 5 peak; 2 baseline |
| 2 | Downtime 2 or 4 days | `repairDowntimeDays` (`base = gain <= 20 ? 2 : 4`, +/- express/yard, floor 1) | source-verified | PASS |
| 3 | Express at 1.5× | `repairQuoteCents` (`REPAIR_EXPRESS_MULTIPLIER = 1.5`) | source-verified | PASS |
| 4 | Yard at half cash + stocked part, skill ≥0.5, 4 crew-hours | `machineRepairQuote` (`vendor === 'yard'`), `repair_machine` skill gate and `REPAIR_YARD_LABOUR_HOURS = 4` | source-verified | PASS — `INSUFFICIENT_SKILL` when < 0.5; `PARTS_UNAVAILABLE` without a `spare-parts` lot |
| 5 | Exact schema and all paths | `repairToolEntries` → `repair_machine` `inputSchema` (`machineId`, `conditionGain`, `vendor` dealer/yard, `workerId`, `express`) | source-verified | PASS |
| 6 | Rejection is non-destructive | Handler validates machine, gain, pending repair, vendor, worker skill, parts availability before any mutation | source-verified | PASS — every refusal returns the original `state` |
| 7 | Condition and hours recover to the post-repair state | `repairMachine` → `withRecomputedResale(machine, condition + gain)`; `readyTick` from `repairDowntimeDays` | source-verified | PASS — `engineHours` is preserved (not reset), matching the quote |
| 8 | Idempotent settlement | `repairLedgerOnceKey` + `postOnceKeyedLedgerEntry` | source-verified | PASS — replay returns `ALREADY_SETTLED`, no double debit |
| 9 | Ledger is balanced and the quote is single-source | `machineRepairQuote` (`totalCents = partsCents + labourCents`); post `repairs` debit = total, `cash` credit = labour, `inventory` credit = parts | source-verified | PASS |
| 10 | Repair resumes paused orders | `pausedWorkOrderIdsForMachine` + `repairResumeWorkOrderIds` | source-verified | PASS — the Night completion pass resumes only the recorded ids |

## Trace

- **Public tool / action / schema.** `repair_machine` (domain `machinery`, order 46, phase `M/A/E`,
  explicit `inputSchema` object with `machineId`, `conditionGain`, `vendor`, `workerId`, `express`).
- **Registration and availability predicate.** `repairToolEntries` spread into `machineryToolEntries`
  → `TOOL_REGISTRY`; phase gate only.
- **Handler.** `repairToolEntries[0].tool.invoke` (`src/farmbench/tools/registry/machinery-repair.ts`).
- **Engine mutation.** `machineRepairQuote` builds the quote; state writes `condition`,
  `resaleValueCents`, `outOfService: true`, `readyTick`, `repairTimeDays`, `repairVendor`,
  `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`; ledger post + optional yard worker
  hours (`updateWorkerDay`, 4 h) or owner wellbeing hours.
- **Scheduler / Night caller.** `createMachinerySystem` completion pass restores a machine whose
  `readyTick` has arrived and resumes its paused orders; `machinery-system.ts` clears
  `outOfService` when the ready tick passes.
- **Persisted state and invariants.** `machine.outOfService`, `readyTick`, `condition`,
  `resaleValueCents`, `repairResumeWorkOrderIds`; `assertStateInvariants` called at the end of the
  handler.
- **Observation / alert.** `get_machinery_status` (`readyTick`, `repairTimeDays`, `repairVendor`,
  `partsStatus`, `repairResumeWorkOrderIds`); `MACHINE_GROUNDED` / breakdown notices.
- **Ledger / NAV settlement.** Post once keyed by
  `repairLedgerOnceKey(machineId, "${workshopJobId}:${condition}:${gain}")`; `repairs` debit =
  total, `cash` credit = labour, `inventory` credit = parts; `valueGainCents` / `netNavCents` are
  returned from the same authority.
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#repairQuoteCents`,
  `src/farmbench/engine/machinery.ts#repairPartsDelayDays`,
  `src/farmbench/engine/machinery.ts#repairDowntimeDays`,
  `src/farmbench/engine/machinery.ts#machineRepairQuote`,
  `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`,
  `src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine`.
- **Evidence class:** `source-verified`; `tests/unit/entity-readiness/equipment-roller.test.ts`
  (R-07) asserts the yard skill gate and the 4-hour crew cost (`committed-artifact`).

## Findings raised

None.
