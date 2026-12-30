# Gate 9 — Settled and durable

## Required proof

Repair cash, accrued debt, liens and NAV post once and survive snapshots, replay and year rollover.

## Trace tuple

| Settlement path | Posting | Once-only mechanism | Replay / duplicate test (source-verified) | Persisted durable artefact | Source symbol | Evidence class |
|---|---|---|---|---|---|---|
| `repair_machine` | `repairs` debit `parts+labour`; `cash` credit `labour`; `inventory` credit `parts` | `repairLedgerOnceKey(machineId, `${workshopJobId}:${condition}:${gain}`)` checked with `hasLedgerOnceKey` before any write; `REPAIR_ALREADY_PENDING` blocks a second claim while `readyTick > ticks` | same tick + same inputs → `ALREADY_SETTLED` (no second cash/condition/parts write) | ledger postings with onceKey, machine fields, inventory, `finance.cashCents` | `machinery-repair.ts#repairToolEntries`; `ledger.ts#repairLedgerOnceKey`, `#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry` | source-verified |
| Shop `open` / `complete` | `open` posts `repairs`/`cash`; `complete` books 0 | one open job per machine (`JOB_ALREADY_OPEN`); `complete` refuses `ALREADY_CONTAINED` | repeated `complete` returns `ALREADY_CONTAINED`; second `open` refused while job open | `extendedSystems.shop.jobs/parts` | `shop.ts#openRepairJob`, `#completeRepairJob` | source-verified |
| Night service | `repairs`/`cash` | `maintenanceScheduled` flag; overdue auto-service runs once per Night | short-cash branch clears the flag and writes `MAINTENANCE_DEFERRED` with no partial post | `lastServiceEngineHours`, `odometerKm`, condition | `machinery-system.ts#runScheduledMaintenance` | source-verified |
| Flat deferred-upkeep accrual | `repairs` debit / `cash` credit `round(points*100/7)` | `programsState.funds[upkeepDeferredAccrualTickKey(clock)]`; annual total/cap keys; `applyUpkeepDeferredAccrual` returns the unchanged state if the tick key exists | second call for same `(year, day, phase)` is a no-op; annual cumulative stops at `upkeepDeferredAccrualAnnualCapCents` | `programsState.funds` keys (persisted in state hash) | `finance-upkeep.ts#applyUpkeepDeferredAccrual`, `#upkeepDeferredAccrualTickKey`, `#upkeepDeferredAccrualAnnualCapCents` | source-verified |
| Time-weighted deferred-upkeep accrual | `repairs` debit / `cash` credit `round(incremental*100/7)` | **None** — no tick marker, no once-key, no cap | **Defect F1:** consecutive Nights post the same increment again; a replay of the same Night that re-enters `postUpkeepTimeWeightedAccrual` on the same state also posts again | ledger postings (memo only) | `upkeep.ts#postUpkeepTimeWeightedAccrual`; `finance/obligations-night.ts#upkeepReserveNight` | source-verified |
| `complete_upkeep` | `repairs`/`labor` debit, `cash` credit | `status === 'done'` → `ALREADY_SETTLED` | repeat returns `ALREADY_SETTLED`; no ledger post | `upkeep.items` | `registry/finance.ts#complete_upkeep` | source-verified |
| Sale / auction | equipment credit capped, gain/loss, cash | replay markers for buy/lease; auction listings closed after sale (`closeMachineAuctionListings`) | `sell_machine` closes listing; `ALREADY_*` checks in auction tool entries | ledger + machinery + auction state | `registry/machinery.ts#sell_machine`; `registry/machinery-auction.ts` | source-verified |
| Ledger balance | all | `postLedgerEntry` validates per-posting debit == credit; `assertLedgerBalanced` re-checks all accounts and posting rows | `assertStateInvariants` runs on the Night close and snapshot reads | ledger accounts + postings | `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified |
| State durability | — | `stateHash = canonicalHash(state)`; `writeSnapshotImpl` hashes `canonicalStringify(state)` and dedupes `(run_id, tick, state_hash)`; `readLedgerRows`/`readEventRows` re-verify stored hashes | a re-committed identical state at the same tick reuses the existing snapshot row instead of duplicating | SQLite snapshot rows, ledger/event rows | `facade.ts#stateHash`; `persistence/snapshot-storage.ts#writeSnapshotImpl`; `ledger.ts#assertLedgerBalanced` | source-verified |
| NAV | `computeNav` sums recorded `resaleValueCents`; `forcedLiquidationNav` applies 0.75 machinery haircut | pure read from state | recomputed at each tick/score without side effects | state-derived | `scoring.ts#computeNav`, `#forcedLiquidationNav` | source-verified |

## Replay and year-boundary assertions (source-derived, not executed)

- Repair: a repeated `repair_machine` call for the same machine at the same tick either hits `REPAIR_ALREADY_PENDING` (machine down) or, after completion, a new quote/job (new once-key). The `ALREADY_SETTLED` branch guarantees no double ledger post for a replayed identical job key.
- Flat accrual: the tick-key check makes a same-tick re-entry a no-op and the total key confirms `cumulativeCents` cannot exceed the annual cap (`upkeep-accrual-cap.test.ts`, committed-artifact, not re-run).
- **F1 breaks the "once-only debt" claim:** `postUpkeepTimeWeightedAccrual` posts the same incremental top-up on each Night within the same week (no tick key), and it is outside the annual total key tracked by `applyUpkeepDeferredAccrual`.
- **F3 breaks year-boundary debt growth:** `deferredFromDay` is a crop-year day with no year index, so the time-weighted incremental becomes zero after rollover until the new year's day passes the old day.
- Snapshots/replay: state is content-hashed and deduped; the ledger's own once-key survives reload because it is stored in `ledger.postings`.
- Year boundary: `runTick`/`advancePhase` rolls day 365 to the next `yearIndex`; `computeNav`, `capacityResourcesForState`, `autoResumeDecision` and `assertStateInvariants` all read the persisted state rather than re-deriving defaults.

## Verdict

**Partially functional.** Repair, shop and service salaries post once and survive replay; snapshot hashing and ledger balance checks hold. The deferred-upkeep time-weighted accrual can post repeatedly and escapes the annual cap (F1), and its "weeks deferred" clock resets at the crop-year boundary (F3).

- Evidence class: source-verified; committed-artifact for the existing `tests/unit/upkeep-accrual-cap.test.ts` (not executed in this pass).
