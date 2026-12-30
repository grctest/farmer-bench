# 08 — Repair and parts

Stage verdict: **Fully functional (source-verified)**.
No runtime probe was performed.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Parts lead time | 0 in stock / 5 peak season / 2 otherwise | `src/farmbench/engine/machinery.ts#repairPartsDelayDays` | source-verified |
| Downtime | base 2 days (gain ≤ 20) or 4 days (gain > 20), + parts delay, −1 express, −1 yard, min 1 | `src/farmbench/engine/machinery.ts#repairDowntimeDays` | source-verified |
| Quote | `repairQuoteCents = max(1, round(resale × gain / 100))`, ×1.5 express (`REPAIR_EXPRESS_MULTIPLIER`) | `#repairQuoteCents` | source-verified |
| Dealer-quote basis | `dealerRepairQuoteCents` prices from `realisticResaleValueCents` (leased from `resaleValueAtCondition`) | `#dealerRepairQuoteCents` | source-verified |
| Dealer path | debit `repairs`, credit `cash` (parts + labour) | `repair_machine` handler | source-verified |
| Yard path | half labour quote (`Math.round(quoted / 2)`), consumes one `spare-parts` inventory lot, requires employed worker skill ≥ 0.5, 4 crew-hours | `machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts` | source-verified |
| Express path | `express: true` => ×1.5 quote, one day shorter | `repairQuoteCents`; `repairDowntimeDays` | source-verified |
| All three paths exposed | `repair_machine` schema has `machineId`, `conditionGain`, `vendor: 'dealer'\|'yard'`, `workerId`, `express` | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified |
| Rejected quote consumes nothing | every refusal (unknown machine, full condition, already pending, bad vendor, exhausted owner, no parts, insufficient cash) returns before `postOnceKeyedLedgerEntry` and before inventory write | `repair_machine` handler ordering | source-verified |
| Idempotent replay | `repairLedgerOnceKey` checked before any write; returns `ALREADY_SETTLED` | handler | source-verified |
| Restored state | `repairMachine(machine, conditionGainApplied, costCents)` sets condition and resale; `outOfService` until `readyTick`; engine hours persist | handler; `src/farmbench/engine/machinery.ts#repairMachine` | source-verified |
| Return to service | `completeReadyRepairs` clears `outOfService` and resumes paused operator-held orders when `readyTick` elapses | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` | source-verified |
| Alert on completion | `REPAIR_COMPLETED` notice with `enablingTool: 'get_machinery_status'` | same | source-verified |
| Dealer/yard quote API | `repairQuoteCents(resaleValueCents, gain, express)` remains exported and is used for the published audit quote | handler | source-verified |

## Trace

- **Tool**: `repair_machine` (`order 46`, `'M/A/E'`), plus `schedule_maintenance`.
- **Handler**: `repairToolEntries[0].tool.invoke`.
- **Engine mutation**: `machineRepairQuote` → `repairMachine` → machine record
  with `outOfService: true`, `readyTick`, `repairVendor`, `partsStatus`,
  `workshopJobId`, `repairResumeWorkOrderIds`.
- **Scheduler/Night**: `completeReadyRepairs` is called at the top of
  `createMachinerySystem` on every tick and clears out-of-service flags at
  `readyTick`.
- **Persisted state**: machine condition/resale, `outOfService`, `readyTick`,
  `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`;
  inventory `spare-parts`; ledger.
- **Observation/alert**: `get_machinery_status`/machine observation reports
  condition, grounded, readyTick, disabling tools; `REPAIR_COMPLETED` notice.
- **Ledger/NAV**: one `repairs`/`cash` debit; NAV recomputed from the restored
  condition; yard path also reduces inventory and accrues labour pay.
- **Invariants**: `assertStateInvariants` on post-invoke; `repairTimeDays`
  validated.

## Notes

- `repairDowntimeDays` returns 1–9 days across the parameter space; the 2/4-day
  base is the prompt's "2 or 4 days" plus lead-time and service adjustments.
- The stone picker has no unique parts category; it uses the shared dealer/yard
  channels exactly like other T1 implements.
