# Repair and parts.

## Scope

Verify `repairQuoteCents` prices parts at 0/5 peak-season/2 baseline, `repairDowntimeDays` at 2 or 4 days, express at 1.5× and yard repair at half cash with skill ≥0.5 and 4 crew-hours. Check `repairToolEntries` exposes full, express and yard paths with an exact schema, a rejected quote consumes nothing, and restored condition and hours match the quote when the cutter returns to the field.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Fully functional (source-verified).** Full dealer, express and yard repair paths are reachable through one closed schema, quote and post agree, and failures leave state untouched.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Quote pricing | `src/farmbench/engine/machinery.ts#repairQuoteCents` = `max(1, round(resale × gain / 100))` × 1.5 when express; `#dealerRepairQuoteCents` prices from live carrying value (leased: condition basis) | source-verified | Express = 1.5× |
| Parts delay 0 / 5 peak / 2 baseline | `#repairPartsDelayDays(inStock, peakSeason)`; `#isPeakRepairSeason` days 110–150 and 270–310 | source-verified | Matches prompt (noting these are parts-delay days, not `repairQuoteCents`) |
| Downtime 2 or 4 days | `#repairDowntimeDays`: base 2 if gain ≤20 else 4; + parts delay; −1 express; −1 yard; floor 1 | source-verified | Matches |
| Yard repair: half cash, skill ≥0.5, 4 crew-hours | `repair_machine` handler in `src/farmbench/tools/registry/machinery-repair.ts`: `labourCents = round(quoted/2)`; `REPAIR_YARD_LABOUR_HOURS` = 4; `found.skill < 0.5` → `INSUFFICIENT_SKILL`; spare-parts lot required (`PARTS_UNAVAILABLE`) | source-verified | Enforced |
| One quote authority | `#machineRepairQuote` (`partsCents`, `labourCents`, `days`, `vendor`, `resumeWorkOrderIds`); `totalCents = parts + labour`; `postOnceKeyedLedgerEntry(repairLedgerOnceKey(...))` | source-verified | One ledger once-key |
| Schema exposes paths | `repair_machine` schema: `machineId`, `conditionGain` (1-100), `vendor` (`dealer`|`yard`), `workerId`, `express`; additionalProperties closed | source-verified | Full/express/yard selectable |
| Rejected quote consumes nothing | Every refusal returns `{ state, code }` unchanged; `REPAIR_ALREADY_PENDING` for an in-progress job; `ALREADY_SETTLED` once-key replay | source-verified | Non-destructive |
| Restored condition matches quote | `#repairMachine(machine, conditionGainApplied, costCents)` updates condition; tool sets `outOfService:true`, `readyTick = now + days`; `completeReadyRepairs` returns it to service and resumes `pausedWorkOrderIdsForMachine` | source-verified | Condition restored on return |
| Hours preserved | Repair does not change `engineHours`; service sets `lastServiceEngineHours` | source-verified | No phantom hours |

## Full trace

- Public tool/action: `repair_machine` (`domain: machinery`, `action: repair`, `phase: M/A/E`), `get_machinery_status` for quote context.
- Registration: `repairToolEntries` spread into `machineryToolEntries`.
- Availability: `machineCapabilityVerdict` gates binding while `outOfService`.
- Handler → engine: `machineRepairQuote` → `postOnceKeyedLedgerEntry` (`repairs` debit; `cash` credit; `inventory` credit for yard parts) → `repairMachine`; `assertStateInvariants(nextState)` called in-handler.
- Scheduler/Night: `completeReadyRepairs` in `createMachinerySystem` restores and resumes on `readyTick`.
- Persisted state: `condition`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`.
- Observation/alert: `get_machinery_status` exposes `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`.
- Ledger/NAV: `repairs` debit = total quote; `repairValueGainCents` / `repairNetNavCents` reported.
