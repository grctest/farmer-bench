# Gate 09 - Settled and durable

**Gate goal:** repair cash, accrued debt, liens and NAV post once and survive snapshots, replay and year rollover.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `repair_machine`, `manage_shop`, `schedule_maintenance`, `defer_upkeep`, `record_collateral_pledge`/`release_lien`/`pay_off_lien`, `sell_machine`/auction tools |
| Registration / availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Handler | See gates 01 and 08 |
| Engine mutation | Once-keyed or one-shot writes listed below |
| Scheduler / Night caller | `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (`:645-694`); `src/farmbench/engine/machinery-system.ts#settleMachineFireLoss` (`:1754-1813`); `#runScheduledMaintenance` (`:2680-2802`) |
| Persisted state | `ledger.postings[].onceKey`, `machinery.machines[].lastRepairKey/lastRepairTick`, shop `jobs[].complete`, `machineAuctions[].status`, `programsState.funds`, `programsState.applications` |
| Observation / alert | `ALREADY_SETTLED` / `REPAIR_ALREADY_PENDING` / `ALREADY_CONTAINED` / `AUCTION_CLOSED` result codes |
| Recovery action | Re-run returns the cached/once-keyed result; no second charge |
| Buyer / disposal gate | Lien markers persist across the sale gate |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (`:150-268`), `#postOnceKeyedLedgerEntry` (`:283-297`), `#assertLedgerBalanced` (`:438-479`); `src/farmbench/engine/scoring.ts#computeNav` (`:1032`); `src/farmbench/engine/facade.ts#stateHash` (`:443-445`); `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (`:62-107`) |
| Exact source symbol | `src/farmbench/engine/ledger.ts#repairLedgerOnceKey`; `src/farmbench/engine/upkeep.ts#postUpkeepTimeWeightedAccrual` |
| Evidence class | source-verified |

## Once-only inventory

| Posting | Guard | Verdict |
|---|---|---|
| `repair_machine` cash/parts | `hasLedgerOnceKey` before write + `postOnceKeyedLedgerEntry` with `repair:<machineId>:<job>:<condition>:<gain>` (`machinery-repair.ts:322-448`) | Once |
| Shop repair condition gain | `job.complete` flag; `ALREADY_CONTAINED` on repeat (`shop.ts:435`, `:441`) | Once per job, but can clear a newer downtime owner (gate 07) |
| Scheduled maintenance | `maintenanceScheduled` cleared in the same write; service heals to 100 so the next Night is not overdue (`machinery-system.ts:2755-2762`) | Once per due event |
| Machine fire cash loss | Ledger once-key `machine-fire-loss:<fireEventId>` (`machinery-system.ts:1777-1789`) | Once |
| Yard fuel tank leak | `postFuelTankLeakCostOnce` keyed by tank and day (committed-artifact `lat.md/machinery-labor.md:35`) | Once |
| Auction failed-sale fee | `relistCostCents` stamped; relist never recharges (`machinery-auction.ts:234-290`) | Once |
| Liens | `collateral_pledge:`/`lien_release:`/`lien_payoff:` markers on `programsState.applications` | Durable |
| Flat upkeep accrual | `funds['upkeep_accrual_tick:<year>:<day>:<phase>']` + annual high-water cap (`finance-upkeep.ts:81-117`) | Once per tick, capped |
| **Time-weighted upkeep top-up** | **None** - no marker, no once-key, no cap (`upkeep.ts:375-433`) | **Not once-only** |

## Durability evidence

- `stateHash` is `canonicalHash` over the whole `FarmState` (`facade.ts:443-445`), so every machine, shop, upkeep and lien field above is part of run identity.
- `writeSnapshotImpl` serializes canonically and stores `(tick, state_hash)`; a re-commit of the same state at the same tick reuses the existing row (`snapshot-storage.ts:69-82`), so reflection retries cannot duplicate snapshots.
- `assertLedgerBalanced` rejects unbalanced postings and duplicate non-empty once keys (`ledger.ts:438-479`); the invariant hub additionally requires ledger cash to equal `finance.cashCents`.
- The clock's year rollover only increments `yearIndex` and resets `day` (`clock.ts:99-131`); no machinery, shop, upkeep or lien field is reset. Year-scoped reads rebase deliberately (`layUpYearIndex`, `coldExposureCount`, accrual markers), and the time-weighted deferral age rebases **accidentally** because it stores no year.

## Replay assertion (source-derived)

Replaying a recorded tick from its snapshot re-executes the same deterministic code over the same state and seeded streams, so it reproduces the same postings. Passing an **already-posted** state back through the finance Night system, however, double-posts the time-weighted upkeep top-up: `postUpkeepTimeWeightedAccrual` recomputes the same increment from unchanged `upkeep.items` and posts it again, while the flat leg is skipped by its tick marker. No other in-scope posting was found with this shape.

## Verdict

**PASS with one durability defect.** Repair cash, fire loss, liens, auction state and NAV survive snapshots, replay-from-snapshot and year rollover exactly once. The time-weighted upkeep top-up is not once-only and can post again on a repeated Night pass over the same state.
