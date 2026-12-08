# Verification

## Run identity

Seed 1 (repeat 2, 3 specified), `standard`, full observability, herd detail,
baseline perturbation, standard difficulty, pragmatist stance, 365 days (730 for
debt/replacement/year-boundary claims).

## Non-re-probed statements (explicit)

- **No runtime probe was run.** No minimal fixed-seed public-dispatcher probe was
  authorized for this task, so no exact calls or hashes are recorded.
- **No tests, lint, typecheck, `lat check`, full checks or live providers were run.**
- All verdicts below are source-derived from current `src/farmbench/` code.

## Source-derived checks

| Check | Result | Symbol |
|---|---|---|
| Wear is bounded per tick | pass — capped at 5 condition points | `machinery.ts#applyMachineWear` |
| Breakdown hazard bounded | pass — 0.25 standalone, 0.6 combined | `machinery.ts#breakdownHazard`; `machinery-system.ts` |
| Grounded machines excluded from slots | pass | `scheduler/capacity.ts#capacityResourcesForState` |
| `DEFAULT_CAPACITY_RESOURCES` is a fallback, not a floor | pass — machines floor only when fleet empty; trucks always fleet-derived | `scheduler/capacity.ts` |
| Overdue service drives a real Night debit | pass | `machinery-system.ts#runScheduledMaintenance` |
| Service gain is bounded | **fail** — full restore to 100 | `machinery-system.ts#runScheduledMaintenance` |
| Deferred accrual capped per year | pass for the first accrual | `finance-upkeep.ts#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP` |
| Repair idempotency key wired | **fail** — no callers | `machinery.ts#applyIdempotentRepair` |
| Lien guard on sale outlets | pass — used in auction/market/structure/lease/manure paths | `lender.ts#lienSaleGuard` |
| Fire/spill losses once-keyed | pass | `machinery-system.ts#settleMachineFireLoss`, `#settleMachineSpills` |

## Replay and year-boundary assertions

- `layUpProtectionActive`/`layUpCoverActive` compare the persisted lay-up year to
  `clock.yearIndex`, so a prior-year lay-up does not leave a phantom slot.
- `repossessExpiredLeases` and `machineAvailableOrdinal` use `dayOrdinal`, so
  lease expiry and delivery survive rollover.
- `upkeepDeferredAccrualTickKey` and `upkeepDeferredAccrualTotalKey` are keyed by
  year/day/phase, so a replay of the same Night cannot accrue twice.
- Fire and spill postings carry `onceKey`s that survive reflection and replay.
- **Open assertion:** `lastRepairKey` is never written, so repair replay safety is
  not proven (F2).

## Enhancement pass

Re-verified against current source on the enhancement pass (no runtime re-probe;
no dispatcher probe authorized):

- **Re-verified in source:** F1 (`machinery-system.ts:2683-2689`,
  `machinery.ts:253-273`), F2 (`machinery.ts:2445-2461`, no external caller),
  F3 (`shop.ts:357-370,423-438`, `machinery-system.ts:1034-1055`), F5
  (`machinery.ts:565-580` vs `:1822-1878`), F6 (`carry-over.ts:93,413-425,714-723`).
- **Corrected:** F4 - `upkeep.ts:394-405` posts only `weighted - base`, so the two
  Night postings do not double-count; the time-weighted leg is nonetheless
  uncapped and has no per-tick marker (`obligations-night.ts:608-610`).
- **New:** NEW-01 - `schedule_maintenance` accepts an out-of-service machine and
  the Night service clears `outOfService` and restores condition 100
  (`machinery.ts:1590-1646`, `machinery-system.ts:2620-2626,2683-2689`).
- **Invalidated:** none.

Queries used: `grep runScheduledMaintenance|completeReadyRepairs|machineMaintenanceCostCents`,
`grep applyIdempotentRepair|repairCompletionKey|isRepairDuplicate|lastRepairKey|lastRepairTick`,
`grep applyUpkeepDeferredAccrual|postUpkeepTimeWeightedAccrual`,
`grep machineSaleQuoteCents|auctionRealisedGrossCents|auctionSettlement`,
`grep PROVISIONAL_SERVICE_PARTS_RATE|PROVISIONAL_SERVICE_FEE_CENTS|GROUNDED_CONDITION`,
`grep REPAIR_ALREADY_PENDING`, plus reads of `machinery-system.ts`,
`machinery.ts`, `shop.ts`, `carry-over.ts`, `finance-upkeep.ts`, `upkeep.ts`,
`machinery-auction.ts` and `obligations-night.ts`.

Evidence-class summary: all enhancement claims are **source-verified**; none are
runtime-probed. Counts: 5 confirmed / 1 corrected / 0 invalidated / 1 new.
