# Stage 02 - Acquisition: cash, lease, lead and used condition

**Stage question:** Does `buy_machine` debit 6,800,000 c once and apply the 35-day lead before the unit is usable; does the lease path charge 153,000 c through the ledger; and does a used unit at condition 58 / 2000 h lower price and work rate while raising breakdown hazard?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Partial | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Buy posts one equipment/cash ledger pair, then appends the asset | src/farmbench/tools/registry/machinery.ts buy_machine (820-1300); src/farmbench/engine/equipment-acquisition.ts#buyMachine (53) | source-verified | Confirmed |
| Lead is stamped on availableYearIndex/availableDay and gated by machineDelivered | src/farmbench/engine/machinery.ts#machineDelivered (694), #machineAvailableOrdinal (683) | source-verified | Confirmed |
| Used units mint at USED_MACHINE_CONDITION 58 with 2000 h and the used market price | src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION (639); registry/machinery.ts buy_machine used branch | source-verified | Confirmed |
| Lease cost is monthly lease x months | src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents (107) | source-verified | Confirmed |
| Late orders are refused before cash moves | src/farmbench/tools/registry/machinery.ts#latePlantingWindowVerdict (515), #liftingWindowRefusal (180) | source-verified | Confirmed |
| Condition lowers the work-rate factor and raises breakdown hazard | src/farmbench/engine/machinery.ts#machineWorkRateFactor (374), #breakdownHazard (317) | source-verified | Confirmed |

## Trace

buy_machine -> catalog row -> tier qualification -> used/lead resolution -> late-window refusal -> dealer quote -> applyEffects(equipment debit, cash credit) -> buyMachine -> order marker/idempotency. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Used price is the catalog used figure and arrives at condition 58 / 2000 h with a 0-day lead; new units keep the full purchase value until wear recomputes it.
- The horizon guard (`LEAD_TIME_EXCEEDS_HORIZON`) and the planting/lifting window guards both run before cash is debited.
- A duplicate equipment acquisition is refused with an enabling sell path, and a repeat same-day order replays idempotently.
