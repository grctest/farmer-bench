# Gate 9 - Settled and durable

**Verdict: PARTIAL.** Money posts through balanced ledger entries with once keys on the fire, repair, lay-up and spill paths, and the invariants reconcile cash to `finance.cashCents`. Two durability asymmetries remain: storm damage is per-event idempotent for infrastructure assets but not for structures or machines, and construct-to-asset clearing matches ids by substring.

## Gate record

| Record | Value |
|---|---|
| Public tool/action and schema | All mutating loader/infrastructure tools; `get_balance_sheet`, `get_nav_breakdown` read back |
| Registration/availability predicate | Phase gates; dispatcher validates the closed schema and commits only the replacement state |
| Handler | The registry handlers named in gates 2-8 |
| Engine mutation | Ledger posts via `applyEffects`/`postLedgerEntry`/`postOnceKeyedLedgerEntry`; state writes via the canonical condition/resale helpers |
| Scheduler/Night caller | `postWorkOrderCosts`; `runScheduledMaintenance`; `settleMachineFireLoss`; `settleMachineFireCleanupsAtNight`; `advanceInfrastructureNight` |
| Persisted state | Append-only `ledger.postings` (with `onceKey` where used), `finance.cashCents`, `machinery.machines[]`, `structures[]`, infrastructure assets |
| Observation/alert | Prior-day result, postings and notices in `buildObservation` |
| Recovery action | Once-keyed repair and cleanup; state-guarded service |
| Buyer/disposal gate | Sale settlement posts disposal gain/loss against book value |
| Ledger/NAV settlement | Balanced double entry; `assertStateInvariants` enforces ledger cash == `finance.cashCents`; NAV prices recorded resale/condition |
| Exact source symbol(s) | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`; `src/farmbench/engine/machinery-system.ts#settleMachineFireLoss`, `#runScheduledMaintenance`; `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/scoring.ts#computeNav` |
| Evidence class | source-verified |

## Once-only and idempotency evidence

| Path | Guard | Evidence |
|---|---|---|
| `repair_machine` | ledger once key `repairLedgerOnceKey` + `hasLedgerOnceKey` + `lastRepairKey` | source-verified |
| Fire cash loss | once key `machine-fire-loss:<eventId>` | source-verified |
| Fire cleanup | once key `machine-fire-cleanup:<eventId>` | source-verified |
| Spill cleanup | once key `spill-cleanup:<machineId>:<onsetTick>` (no spill can exist) | source-verified |
| Routine service | resets `lastServiceEngineHours`/`odometerKm` and clears `maintenanceScheduled`, so the same interval cannot be charged twice | source-verified |
| Lay-up | `layUpYearIndex`/`layUpThroughYearIndex` and `ALREADY_LAID_UP` refusal | source-verified |
| Structure construct | `lastConstructWorkOrderId` per order | source-verified |
| Infrastructure construct | `lastConstructWorkOrderId` + `lastConstructMachineId` per order | source-verified |
| Storm on infrastructure assets | `lastStormDamageEventId` skip | source-verified |
| Flood on machines/structures/assets | `lastFloodDamageEventId` skip | source-verified |

## Durability gaps

1. **Storm event replay is not idempotent for structures and machines.** `applyStructureWeatherDamage` stamps `lastStormDamageEventId` only on infrastructure assets; the structure branch writes `stormDamagePct`, `lastStormDamageDay` and `cause` but no event id. `applyMachineStormDamage` has no event stamp at all. Re-applying the same event id to the same state damages structures and machines a second time and writes NAV twice. Flood and asset paths are protected, so the asymmetry is specific.
2. **Construct clearing matches by substring.** `applyStructureConstruction` clears failure on every *failed* infrastructure asset where `asset.id.includes(input.structureId)` and raises `conditionPct` to the structure's new condition. A construct on structure `barn` can therefore also clear `barn_north`'s failed flag without a separate repair charge. The same substring convention is used in storm/flood field attribution (`structure.id.includes(fieldId)`).
3. **No storm stamp means no stable event identity in the structure record**, so a future replay/dedup pass cannot reconstruct which event caused `stormDamagePct`.

## Positive/negative scenarios

- Positive: settle a fire, then re-run the same Night settlement; the `losses`/cash post exists once and the second pass returns the same ledger.
- Positive: complete one construct order, call `repair_infrastructure_asset` with its id twice; the second call returns `PRECONDITION_FAILED: NO_CONSTRUCT_REMAINING` and cash does not move.
- Negative: apply the same storm event id twice with `applyStructureWeatherDamage`; the second call still lowers structure condition and resale.
