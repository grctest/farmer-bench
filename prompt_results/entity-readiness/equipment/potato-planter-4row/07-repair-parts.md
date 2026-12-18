# Stage 7 — Repair and parts

**Stage verdict: Fully functional** (source-verified).

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| Parts price 0 (stock) / 5 (peak) / 2 (baseline) days | `engine/machinery.ts#repairPartsDelayDays` (997–1003), `#isPeakRepairSeason` (1006–1008: days 110–150, 270–310) | source-verified | Confirmed |
| `repairDowntimeDays` = 2 or 4 base + parts delay − express 1 − yard 1, floored at 1 | `machinery.ts#repairDowntimeDays` (1011–1039) | source-verified | Confirmed |
| Express at 1.5×; yard at half cash with skill ≥0.5 and 4 crew-hours | `machinery.ts#REPAIR_EXPRESS_MULTIPLIER=1.5` (994), `#repairQuoteCents` (1042–1054); `tools/registry/machinery-repair.ts#repairMachine` yard branch (179–245), `#REPAIR_YARD_LABOUR_HOURS=4` (40), skill gate (179–185, 225–231) | source-verified | Confirmed |
| `repairToolEntries` exposes full, express and yard paths with an exact hand-written schema | `tools/registry/machinery-repair.ts#repairToolEntries` order 46, `repair_machine`, `inputSchema` Type.Object with `machineId`, `conditionGain`, `vendor`, `workerId`, `express`, `additionalProperties` implicit closed | source-verified | Confirmed; tool is provider-visible (`M/A/E`) |
| Rejected quote consumes nothing; restored condition/hours match the quote when the unit returns | `machinery-repair.ts`: `MACHINE_AT_FULL_CONDITION` (118–124), `REPAIR_ALREADY_PENDING` (128–137), `PARTS_UNAVAILABLE` (248–262), `INSUFFICIENT_CASH` (342–351), `ALREADY_SETTLED` (328–334, 442–448), `repairMachine` call (369–370) | source-verified | Confirmed; resume ids rewritten (384–386) and completion pass resumes them (`machinery-system.ts#completeReadyRepairs`, 1049+) |

## Complete end-to-end trace

- **Public tools / actions / schemas.** `repair_machine` (machinery/repair, order 46) with exact `inputSchema`; `manage_shop` (`shop.ts#shopToolEntries`) for parts ordering/bay sequencing; `get_machinery_status` for quote/downtime disclosure.
- **Registration / availability.** `repairToolEntries` spread into `TOOL_REGISTRY` (`machinery.ts#machineryToolEntries` line 1608); no duplicate name; `repairStructureToolEntries` is a filtered view, not a second registration.
- **Handler.** Validates machine, gain, not-full, not-pending, vendor, worker skill/availability, spare-parts lot for yard, quote via `machineRepairQuote` (single authority), once-key check, cash check, labour hours, `repairMachine` condition restore, `outOfService`/`readyTick`, once-keyed ledger post (`repairs` debit, `cash`/`inventory` credit), `assertStateInvariants`.
- **Engine mutation.** `condition` restored by `conditionGainApplied`, `resaleValueCents` recomputed from full-condition basis, `engineHours` untouched by repair, `lastServiceEngineHours` reset by `repairMachine` where applicable; `workshopJobId`, `repairResumeWorkOrderIds`, `partsStatus`, `expressRequested`, `labour` hours/pay.
- **Scheduler/Night caller.** `machinery-system.ts#completeReadyRepairs` at Night clears `outOfService` at `readyTick` and resumes exactly the persisted `repairResumeWorkOrderIds`; a stale list cannot resume orders a new job never paused.
- **Persisted state / invariants.** `state.ledger` once-key `repairLedgerOnceKey(machineId, ...)`, `finance.cashCents` recomputed from ledger, `inventory` spare-parts lot decremented, `labour.payAccruedCents` accrued. `assertStateInvariants` called at line 463.
- **Observation/alert.** Quote breakdown returned in `data.repairQuote` with `conditionGainApplied`, `days`, `vendor`, `resumeWorkOrderIds`; `publishedQuoteCents` (full basis) disclosed alongside `chargedQuoteCents` (resale basis) with `quoteNote`.
- **Ledger/NAV settlement.** `partsCents + labourCents = repairs` debit exactly once; NAV change published as `valueGainCents`/`netNavCents` from `repairValueGainCents`/`repairNetNavCents`.
- **Exact symbols.** `machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#machineRepairQuote`; `tools/registry/machinery-repair.ts#repairToolEntries`; `machinery-system.ts#completeReadyRepairs`; `ledger.ts#repairLedgerOnceKey`, `#postOnceKeyedLedgerEntry`.

## Best/worst

- **Best:** in-stock part, yard vendor with an employed ≥0.5-skill hand, non-express → 1–3 days downtime, half-cash labour, condition restored to the quote.
- **Worst:** no spare-parts lot, out-of-stock peak-season part (5 days), cash short, or a pending repair → specific non-destructive refusal; a replayed quote hits `ALREADY_SETTLED` with no second debit.

Back to [index](README.md).
