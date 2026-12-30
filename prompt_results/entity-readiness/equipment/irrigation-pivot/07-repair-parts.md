# 07 — Repair and parts

## Scope

`repair_machine` pricing through `repairQuoteCents`/`repairNetNavCents`, downtime (2/4 + parts 0/5/2, −1 express, −1 yard, floor 1), express 1.5×, yard half cash + spare-parts lot + skill ≥ 0.5 for 4 crew-hours, NAV debited once, and burst-pipe repair as persisted consequence.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Quote record | `src/farmbench/engine/machinery.ts#machineRepairQuote`: `days`, `labourCents` (yard = half quote, dealer = quote), `partsCents` (yard only), `totalCents`, `valueGainCents`, `netNavCents` | source-verified |
| Dealer quote basis | `dealerRepairQuoteCents(machine, gain, express)` on `realisticResaleValueCents` (leased kit on condition basis); `repairQuoteCents` = `round(resale * gain / 100)` (min 1) × 1.5 if express | source-verified |
| Downtime | `repairDowntimeDays`: base 2 (gain ≤20) or 4; + `repairPartsDelayDays(partsInStock, peakSeason)` = 0 / 5 (peak day 110–150 or 270–310) / 2; −1 express; −1 yard; `max(1, …)` | source-verified |
| Express | `REPAIR_EXPRESS_MULTIPLIER = 1.5`; reduces downtime by 1 day | source-verified |
| Yard repair | `repair_machine` handler: `vendor: 'yard'` requires a `spare-parts` inventory lot (else `PARTS_UNAVAILABLE`), consumes 1 unit, charges `round(quoted/2)` labour plus the part's charged value; requires an employed worker (or owner) with `skill >= 0.5` (`INSUFFICIENT_SKILL`) for 4 crew-hours (`REPAIR_YARD_LABOUR_HOURS = 4`) | source-verified |
| Idempotency | `repairLedgerOnceKey(machineId, workshopJobId:condition:gain)` + `hasLedgerOnceKey` → replay returns `ALREADY_SETTLED`; `postOnceKeyedLedgerEntry` posts `repairs` = `totalCents`, `cash` = `labourCents`, inventory = part value | source-verified |
| Pending repair guard | `outOfService && readyTick > ticks` → `REPAIR_ALREADY_PENDING` (no re-quote/double-post) | source-verified |
| Resume list | `pausedWorkOrderIdsForMachine` → `repairResumeWorkOrderIds` persisted; `completeReadyRepairs` resumes exactly that list and clears it | source-verified |
| NAV | `repairNetNavCents(machine, gain, cost) = repairValueGainCents − max(0, cost)`; `repairMachine` uses `withRecomputedResale` | source-verified |
| Burst pipe | `src/farmbench/engine/water-rights.ts#burstPipeOutcome` charges `BURST_PIPE_REPAIR_COST_CENTS` (65,000¢) and sets `burstUntilDay` for `BURST_REPAIR_WINDOW_DAYS = 21`; `repair_burst_pipe` (infrastructure, phase `M/A/E`) clears the stamp and does not double-charge when `burstCostPosted` is true | source-verified |
| Burst gate | `pipeBurstIrrigationGate` / `applyBurstFromField` → `PIPE_BURST_ACTIVE` with `enablingTool: 'repair_burst_pipe'` for both order-time and completion-time irrigation | source-verified |
| Observation | `get_machinery_status`: `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`, `repairQuoteCents`; repair tool returns the quote breakdown | source-verified |

## Gate results

| Gate | Result |
|---|---|
| Exposed | Pass — `repair_machine`, `repair_burst_pipe`, `manage_shop` (optional), `get_machinery_status` |
| Reachable | Pass — parts, worker and cash gates are reachable and priced |
| Executed | Pass — handler posts the ledger, consumes parts, sets `outOfService` + `readyTick` |
| Effective | Pass — downtime, parts delay, express and yard economics are enforced from persisted state; NAV is recomputed from the full-condition basis |
| Observable / recoverable | Pass — `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_CASH`, `MACHINE_AT_FULL_CONDITION` are specific; burst names `repair_burst_pipe` |
| Settled / durable | Pass — `postOnceKeyedLedgerEntry`; NAV and condition persist |
| Repeatable | Pass — multiple repair cycles; replay cannot double-charge |

## Notes

- `repair_machine` exposes `conditionGain` default 20; a caller can request any 1..100 gain (priced pro-rata).
- `manage_shop` (`orderParts`, `openRepairJob`, `completeRepairJob`) is an optional seam that sequences the same `repairMachine` authority; the primary path is `repair_machine`.

## Stage outcome

**Fully functional (technical)** — repair economics, downtime, parts and burst repair are live and caller-proof.

**Evidence class:** source-verified. **Runtime:** not probed.
