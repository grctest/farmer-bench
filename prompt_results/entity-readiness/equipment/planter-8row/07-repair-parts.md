# Stage 7 — Repair and parts

**Stage verdict: Fully functional** (source-verified).

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| repair quote = resale × gain / 100 (min 1), express ×1.5 | `machinery.ts#repairQuoteCents` | source-verified | Pass |
| dealer quote on current NAV basis | `dealerRepairQuoteCents` | source-verified | Pass |
| downtime 2 or 4 days | `repairDowntimeDays` base `gain <= 20 ? 2 : 4` | source-verified | Pass |
| parts delay 0 in stock, 5 peak, 2 otherwise | `repairPartsDelayDays`; peak days 110–150, 270–310 | source-verified | Pass |
| express −1 day, +50% cost | `repairDowntimeDays`, `repairQuoteCents` | source-verified | Pass |
| yard = half cash, skill ≥ 0.5, 4 crew hours | `machineRepairQuote` (labour/2), handler skill gate, `REPAIR_YARD_LABOUR_HOURS=4` | source-verified | Pass |
| yard needs a spare-parts lot (consumed) | `repair_machine` handler (`PARTS_UNAVAILABLE`) | source-verified | Pass |
| repair tool entry exposed | `machinery-repair.ts#repairToolEntries` | source-verified | Pass |
| rejected repair debits nothing | all gates occur before `postOnceKeyedLedgerEntry`; `assertStateInvariants` only on success | source-verified | Pass |
| planter under repair cannot plant | `machineCapabilityVerdict` (`outOfService`) + attachment check | source-verified | Pass |
| quote/condition change posts once | `settlementKey` + `hasLedgerOnceKey`; repeat → `ALREADY_SETTLED` | source-verified | Pass |
| repair in progress cannot be re-quoted | `REPAIR_ALREADY_PENDING` | source-verified | Pass |

## Complete trace

- **Public tool / schema:** `repair_machine` with `machineId`,
  `conditionGain` (1–100, default 20), `vendor` (`dealer`|`yard`),
  `workerId`, `express`. `schedule_maintenance` for routine service.
- **Registration / availability:** `repairToolEntries` merged into the registry;
  machinery domain, phase `M/A/E`.
- **Handler:** lookup machine → validate gain → `MACHINE_AT_FULL_CONDITION` /
  `REPAIR_ALREADY_PENDING` → vendor/worker/skill checks → (yard) spare-parts
  consumption → `machineRepairQuote` → `INSUFFICIENT_CASH` check → stamp
  `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`,
  `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds` → post once-through
  ledger (`repairs` debit; `cash` credit labour; `inventory` credit parts).
- **Engine mutation:** `repairMachine(machine, conditionGainApplied, costCents)`
  raises condition and recomputes resale via `withRecomputedResale`.
- **Scheduler / Night:** `completeReadyRepairs` at machinery tick clears
  `outOfService` at `readyTick` and resumes the captured paused orders; while
  down, `machineCapabilityVerdict` blocks the planter/tractor.
- **Persisted state:** the machine record above; `ledger`; `inventory` (yard
  parts); `labour.workers[].payAccruedCents` + fatigue (yard).
- **Observation / alert:** `get_machinery_status` exposes `outOfService`,
  `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`,
  `repairResumeWorkOrderIds`. `MACHINE_BREAKDOWN` / `REPAIR_COMPLETED` alerts
  carry `repair_machine` / `activate_work_order`.
- **Ledger / NAV:** one repairs debit and cash credit (plus inventory credit for
  yard parts); condition raise lifts resale → NAV by the same basis used in the
  quote (`repairValueGainCents`).
- **Invariants:** condition 0..100, resale recomputed; ledger once keys prevent
  double posting.

## Findings touching this stage

None open. (F-10 only affects hp/trafficability rejections, not repair.)
