# Verification

## Method

Source-only. No app, dispatcher probe, test, lint, typecheck, `lat check`, full
check chain or live provider was run (batch RULES). Runtime is **not re-probed**.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| V1 | Four asset ids exist in the catalog | Pass | `equipment.json` |
| V2 | Opening fleet owns class-7 combine and both headers | Pass | `equipment.json#starting_fleet` |
| V3 | Opening combine is stamped with its 350 bu grain tank | **Fail** | [[src/farmbench/engine/scenario.ts#buildStartingState]] |
| V4 | Purchased combines get a grain tank | Pass | `buy_machine`/`lease_machine` stamp `grainTankCapacityBu` |
| V5 | Wrong header refused or priced | Pass | `headerMismatchAtOrder`, `headerMismatchOutcome` |
| V6 | Header-mounted-on-non-combine refused | Pass | `checkMachineConfigure` (`header requires combine mount`) |
| V7 | Extreme settings reduce lot quantity/value once | Pass | `combineLossFromSettings`; `combineLossApplied` |
| V8 | Combine loss cannot be applied twice | Pass | `hasCombineLossApplied` |
| V9 | Rock ingestion posts 25,000c + downtime | Pass | `rockIngestionOutcome`, `applyHarvestDowntime` |
| V10 | Rock trap can be engaged | **Fail** | no writer |
| V11 | Stone damage reaches condition and ledger | Pass | `postHarvestLedger` |
| V12 | Wet lot gets a holding clock | Pass | `withWetHoldingClockAtHarvest` |
| V13 | Grain-path cleanout is recorded and enforced | **Fail** | no caller; mint omits verdict |
| V14 | Tank-full gate works for the opening combine | **Fail** | no tank seam |
| V15 | `unload_grain` can move the whole harvest lot | **Fail** | tank counter cap; non-bu unit mismatch |
| V16 | Header wear is independent of combine hours | Pass | `headerBreakageHazard`, `workingHeaderMachineId` |
| V17 | Repair is once-keyed | Pass | `repairLedgerOnceKey` |
| V18 | Sale/auction consume condition, not caller labels | Pass | `machineSaleQuoteCents`, `auctionRealisedGrossCents` |
| V19 | Service is bounded and does not bypass downtime | **Fail** | `runScheduledMaintenance` |
| V20 | Fire path is wired and once-keyed | Pass | `rollMachineFireIgnition`, `settleMachineFireLoss`, `settleMachineFireCleanup` |

## Replay / year-boundary assertions (source-derived, not executed)

- Lot ids are `L-<order id>` (plus `-STRAW` and unload remainders), so a replay cannot mint a second lot.
- `combineLossApplied` is persisted on the lot and read before any second write.
- Wet-holding and storage-quality clocks use year/day ordinals and survive the boundary.
- Calibration ordinals are absolute day ordinals.
- Repair/fire once-keys persist in the journal.
- No year-rollover reset of machine condition/hours/settings was found.

## Authorized probe evidence

None.

## Explicit non-re-probed statements

- Seeds 1/2/3 and 365/730-day outcomes.
- Seeded stone, lodging, moisture and breakdown draws.
- Buyer behavior and auction draws.
- Agent observability of the notices.
