# 7. Repair and parts

## Scope

`repairQuoteCents`, `repairDowntimeDays`, `repairToolEntries`; 2 or 4 days of downtime plus parts delay 0/5/2; express 1.5×; yard repair at half cash with skill ≥0.5 and 4 crew-hours; a rejected repair debits nothing; a baler under repair cannot bale; the quote and condition change post once.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Downtime: 2 (≤20 gain) or 4 (>20) + parts delay | `src/farmbench/engine/machinery.ts#repairDowntimeDays` (1059), `#repairPartsDelayDays` (0/5/2), `#isPeakRepairSeason` | source-verified | Pass (`Math.max(1, base + delay − express − yard)`) |
| Quote = NAV-basis gain × gain% (express ×1.5) | `machinery.ts#repairQuoteCents` (1090), `#dealerRepairQuoteCents` | source-verified | Pass |
| Yard repair half cash + skilled worker 4 h + parts lot | `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` (57) | source-verified | Pass with owner exemption (F-BAL-08) |
| Rejected repair debits nothing | `repair_machine` returns before `postOnceKeyedLedgerEntry` on every refusal | source-verified | Pass (`UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `ALREADY_SETTLED`) |
| Under-repair baler cannot bale | `machineGrounded`/`outOfService` gates in dispatch; `resolveFleetBinding`; `readyTick` | source-verified | Pass — `MACHINE_OUT_OF_SERVICE` / `MACHINE_NOT_DELIVERED` |
| Repairs debit once | `repairLedgerOnceKey` + `postOnceKeyedLedgerEntry` (once-key) | source-verified | Pass |
| Condition write recomputes resale | `repairMachine` → `withRecomputedResale` | source-verified | Pass |
| `repairToolEntries` registered | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified | Pass (`repair_machine` order 46, `repair_structure` 46.5, `recalibrate_sensor` 46.75) |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `repair_machine`: `machineId`, `conditionGain` (1–100), `vendor` (`dealer`/`yard`), `workerId`, `express`. |
| Registration / availability | `repairToolEntries` (order 46, M/A/E). |
| Handler | validates machine, condition, pending state, vendor, worker/skill, yard parts lot; computes `machineRepairQuote`; checks cash; posts once-keyed ledger; sets `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`. |
| Engine mutation | `repairMachine(machine, gain, cost)` → condition + resale; inventory consumed for yard parts; worker pay accrued for yard. |
| Scheduler / Night caller | Machinery completion pass resumes the recorded `repairResumeWorkOrderIds`; `resolveFleetBinding` blocks a grounded unit. |
| Persisted state & invariants | `machine.outOfService`, `readyTick`, `repairTimeDays`, `workshopJobId`, `repairResumeWorkOrderIds`, `inventory` spare-parts, ledger. |
| Observation / alert | `get_machinery_status` publishes `readyTick`, `repairTimeDays`, `partsStatus`, `repairVendor`; alerts name `repair_machine`. |
| Ledger / NAV settlement | `repairs` debit = `partsCents + labourCents`; `cash` credit = labour; `inventory` credit = parts; NAV recomputed on condition gain. |
| Exact source symbol(s) | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#repairDowntimeDays`, `#repairPartsDelayDays`, `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`. |

## Detail

- **Express** — 1.5× cost, one day shorter; `partsStatus: 'express'` when out of stock.
- **Yard** — 4 crew-hours, skill ≥0.5 required for a worker; an owner-only farm is exempt from the skill floor (F-BAL-08).
- **Refusals** — never write state; a retry after an `ALREADY_SETTLED` returns the same quote.

## Findings

- **F-BAL-08 (Low)** — owner yard skill exemption + top-level `netNavCents` omits parts.

## Stage status

**Partially functional (source-verified)** via the owner-yard details in F-BAL-08; core downtime/quote/once-key paths live. No runtime probe.
