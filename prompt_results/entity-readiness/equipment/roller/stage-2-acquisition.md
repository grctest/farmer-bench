# Stage 2 — Acquisition: cash, lease and used condition

Stage verdict: **Partially functional**. Evidence class: **source-verified**.

A cash purchase debits 700000¢ once, stamps ownership and places the roller in the yard immediately (lead 0); a used purchase debits 367500¢ with condition 58 / 2000 h / a derived lower resale basis; duplicate machine IDs are refused. Leasing posts 15750¢ month 1 plus 11 scheduled payments, but the lease seam is never persisted — the leased roller becomes permanent zero-basis capacity and the `machine.leased` auction guard is dead (R-02).

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| `buy_machine` debits catalog cash price once via ledger-equivalent posting | source-verified | `src/farmbench/tools/registry/machinery.ts:352-355,463-483`; `src/farmbench/engine/equipment-acquisition.ts:17-44` | Executed, Settled |
| Duplicate machine ID refused | source-verified | `machinery.ts:356-363`; `src/farmbench/engine/state/invariants.ts:794-797` | Effective, Settled |
| Zero-day lead → delivered same tick | source-verified | `machinery.ts:355,425-462`; `src/farmbench/engine/machinery.ts:378-398` | Reachable |
| Used path: 58 condition, 2000 h, lower resale, lower work rate, higher hazard | source-verified | `machinery.ts:331-341,430-445`; `machinery.ts:214-221,201-211` | Effective |
| Lease month 1 posts 15750¢ rent/cash and schedules 11 more | source-verified | `machinery.ts:705-779` | Executed, Settled |
| `leaseMachineCostCents` reaches only result data, not ledger authority | source-verified | `equipment-acquisition.ts:70-76`; `machinery.ts:823` | Effective (R-10) |
| Lease state not persisted; auction lease guard dead; no expiry writer | source-verified | `machinery.ts:785-811,821,834-835`; `src/farmbench/engine/state/land-state.ts:40-42`; `src/farmbench/tools/registry/machinery-auction.ts:44-50` | Effective, Observable, Repeatable (R-02,R-11) |
| Cash/asset/liability balanced under `assertStateInvariants` | source-verified | `src/farmbench/engine/ledger.ts:132`; `src/farmbench/engine/state/invariants.ts:89` | Settled |

## Full trace

- **Public tool / action + exact schema:** `buy_machine` (domain `machinery`, action `buy`, phase `M/A/E`, generated schema admitting `equipmentId`, `machineId`, `used`, `financed`, `options`, `dry_run`), `lease_machine` (action `lease`), `sell_machine` (action `sell`); `start_work_order` is not needed for acquisition. Aliases `equipment_id`→`equipmentId`, `machine_id`→`machineId` via `src/farmbench/tools/registry-types.ts:206-269`.
- **Registration / availability predicate:** `machineryToolEntries` (`machinery.ts:180,309,511,683`); no availability predicate; dry-run wrapping via `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts:385-404`).
- **Handler:** `buy_machine.invoke` `machinery.ts:315-505`; `lease_machine.invoke` `machinery.ts:689-838`; `buyMachine` `equipment-acquisition.ts:17`; `leaseMachineCostCents` `equipment-acquisition.ts:71`.
- **Engine mutation:** `applyEffects` posts equipment debit / cash credit (`machinery.ts:463-480`), then `buyMachine(..., cashAlreadyPosted: true)` appends the machine and records purchase basis (`equipment-acquisition.ts:29-43`); lease posts rent debit / cash credit and appends 11 `lease_payment` scheduled items (`machinery.ts:741-817`).
- **Scheduler / Night caller:** `schedule_maintenance` and `advanceFinancialLifecycles` are Night-side; acquisition itself is synchronous at the tool boundary.
- **Persisted state + invariants:** machine ID uniqueness (`invariants.ts:794-797`); `ledger cash === finance.cashCents` (`invariants.ts:89`); purchase cost basis capped by equipment ledger at `machinery.ts:553-556`.
- **Observation / alert:** `get_machinery_status` reports condition, hours, valuation and delivery state (`machinery.ts:239-300`) but not lease state (R-11).
- **Ledger / NAV settlement:** NAV sums `machine.resaleValueCents` (`src/farmbench/engine/scoring.ts:461-463`); leased machine has `resaleValueCents: 0`, so it contributes no asset value while still supplying capacity (R-02).
- **Exact source symbols:** `buyMachine` `equipment-acquisition.ts:17`; `leaseMachineCostCents` `equipment-acquisition.ts:71`; `buy_machine` `machinery.ts:309`; `lease_machine` `machinery.ts:683`; `USED_MACHINE_CONDITION` `src/farmbench/engine/machinery.ts:335`; `machineWorkRateFactor` `machinery.ts:214`.

## Result

Cash and used paths pass. Lease is partially implemented: the payment obligation is real and reaches the ledger, but the return/expiry and the per-machine lease flag are absent (R-02 High, R-10 Low, R-11 Low).
