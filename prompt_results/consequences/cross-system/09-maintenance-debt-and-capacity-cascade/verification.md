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
