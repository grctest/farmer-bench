# Stage 6: Cost settlement — harvest-logistics-farmer

## Stage verdict

Partially functional (immediate charges real; future/deferred settlement dead — source-verified)

## Scope

Reconcile crew charges, contractor expenses, scheduler fuel/wear, repair/downtime and harvested quantity/value to one ledger and NAV; trace every Night caller.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Mutation tools `manage_harvest`, `hire_contractor`, `repair_machine`, `refuel_tank`; read tools `get_nav_breakdown`, `get_financial_report` | source-verified |
| Provider schema / fallback / aliases | Finance and field_work are in `DRY_RUN_DOMAINS`; `dry_run` keys injected at export and validated at dispatch | source-verified |
| Dispatcher validation | Dispatcher enforces phase locks, `dry_run` support, idempotency and `requireToolResultCode` on every posting tool | source-verified |
| Handler | `bookCustomCrew` → `postLedgerEntry`; immediate `hire_contractor` → `postLedgerEntry` plus `machineFuelBurnL`/`applyMachineWear` charges; `settleDueContractorBookings` is a helper only | source-verified |
| Engine mutation | Ledger entries debit `contractor_expense`, `fuel`/`repairs` and credit `cash`; `finance.cashCents` recomputed from `accountBalanceCents(ledger,'cash')` | source-verified |
| Scheduler / Night caller | `createFinanceSystem`/`settlementSweepsNight` runs many Night helpers but not `settleDueContractorBookings`; scheduler posts fuel/wear per tick | source-verified |
| Persisted state / invariants | Ledger balance invariant ties `accountBalanceCents` to `finance.cashCents`; scheduled booking ids are unique | source-verified |
| Observation / alert | `buildObservation` exposes `cashFlow`, payables, `contractor.bookings` and previous-day postings | source-verified |
| Ledger / NAV / scoring | `computeNav`/`scoreFarmRun` include cash, inventory, growing crops, machinery, obligations and liabilities; `bankruptcyReason` gates terminal state | source-verified |

## Positive path

An immediate crew hire posts one balanced entry, scheduler harvest converts a mature stand to graded inventory, and NAV rises by lot value less the contractor/fuel/wear charges; `assertLedgerBalanced` and the cash invariant hold after a tick.

## Negative / guard path

A future booking leaves a payable obligation but never posts cash or creates work; if cash is short at a due booking the helper would defer it, but since the helper is dead no deferral notice is produced in current source.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/coop-system.ts#settleDueContractorBookings
- src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight
- src/farmbench/engine/scheduler/index.ts#createSchedulerSystem
- src/farmbench/engine/machinery.ts#machineFuelBurnL
- src/farmbench/engine/machinery.ts#applyMachineWear
- src/farmbench/engine/scoring.ts#scoreFarmRun

## Evidence labels

**source-verified** for all registry, handler, mutation, Night, observation and scoring rows; **historical** for any prior `agent-readiness*/` lead; **committed-artifact** for the published reference baseline. No row is **runtime-probed**: no dispatcher run, test, script, provider or seed probe was executed.

## Stage-specific findings


- **H-33-1 (High)** — Future booking settlement is helper-only; no Night caller posts or releases it.
