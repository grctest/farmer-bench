# Verification - tractors and drawbar implements

Run identity: seed `1`, ruleset `standard`, observability `full`, livestock
detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, horizon 365 days (730-day reasoning for year-boundary claims).
Seeds `2` and `3` are specified by the audit contract but **not executed**.
`realism_v1` seam runs are **not executed**.

## Authorized probe evidence

**None.** No probe was authorized for this audit. No public-dispatcher call,
seed run, test, lint, typecheck, `lat check`, full check chain or live provider
was executed. Every statement below is source-derived.

## Source-derived checks performed

| # | Check | Result | Anchor |
|---|---|---|---|
| 1 | Six asset rows exist with the audited ids and stats | Present | `src/farmbench/catalog/data/equipment.json` |
| 2 | Opening fleet stamps condition/hours and resale basis | Present | `scenario.ts#buildStartingState` (lines 586-640) |
| 3 | One shared capability gate used by activation and dispatch | Present | `scheduler/machine-capability.ts#machineCapabilityVerdict`; `registry-work-order-activation.ts` line 924; `scheduler/index.ts` line 1044 |
| 4 | Power pairing refuses a 75 hp tractor on a 150 hp implement | Present | `machinery.ts#checkMachineConfigure` (lines 913-927); `machine-capability.ts` (781-798) |
| 5 | Both halves of a pair can pause the same order | Present | `machinery-system.ts` lines 553-587 |
| 6 | Wear is capped per pass | Present | `machinery.ts#applyMachineWear` (`Math.min(5, ...)`) |
| 7 | Breakdown hazard and total are capped | Present | `#breakdownHazard` (0.25), `#machineBreakdownProbability` (0.6) |
| 8 | Fuel never draws below the 5 L reserve and a dry draw stalls | Present | `machinery.ts#fuelBurnAgainstReserve`; `machinery-system.ts` lines 410-420, 511-517, 588-600 |
| 9 | Service clock has a live binding consequence and a Night debit | Present | `machine-capability.ts` lines 246-256; `machinery-system.ts#runScheduledMaintenance` |
| 10 | Calibration uplift is read by fuel and seedbed settlement | Present | `machinery-system.ts#regimeFuelUplift`; `crop-operations.ts` lines 1864-1878 |
| 11 | Cold exposure skips out-of-service machines | Present (prior F-01-03 resolved) | `machinery-system.ts` lines 2622-2627 |
| 12 | Lay-up protection accepts the following year | Present (F-01-01 open) | `machinery-system.ts#layUpProtectionActive` |
| 13 | Explicit lay-up branch is unreachable | Present (F-01-02 open) | `machinery-system.ts` line 2443 |
| 14 | Fuel reserve notice id has no day stamp | Present (F-01-04 open) | `machinery-system.ts` line 2331 |
| 15 | Machine spill has no production writer | Confirmed (F-01-05) | repository search: `recordMachineSpill`/`containMachineSpill` only in `machinery.ts` |
| 16 | Fuel expense is posted at refuel and again at burn | Confirmed (F-01-06) | `machinery-logistics.ts` lines 1079-1098; `scheduler/index.ts#postWorkOrderCosts` lines 2145-2197 |
| 17 | Machine fuel-quality stamp has no caller | Confirmed (F-01-07) | repository search: `stampMachineFuelQuality` only in `machinery.ts` |
| 18 | Auto-dispatch claims machines/operators but not attachments | Confirmed (F-01-08) | `scheduler/index.ts` lines 782-830, 1216-1274; `boundAttachmentIds` only in `registry-work-order-activation.ts` |
| 19 | Fouling helpers have no consumer | Confirmed (F-01-09) | repository search: helpers only in `machinery-logistics.ts` |
| 20 | No year-rollover reset of machinery state | Confirmed | `clock.ts#advancePhase` only advances the date |
| 21 | Sale quote, auction hammer and forced NAV all price condition/hours | Present | `machinery.ts#machineSaleQuoteCents`, `#auctionRealisedGrossCents`; `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75` |
| 22 | Once keys guard repair, fire, fire cleanup, spill, leak | Present | `ledger.ts`, `machinery-system.ts`, `emergency-response.ts` (table in gate 9) |

## Replay and idempotency assertions (source-derived)

1. Re-running the same Night tick after a reflection cannot double-post fire
   loss or cleanup: both check `postings.some(p => p.onceKey === key)` before
   posting.
2. Replaying `repair_machine` with the same machine, tick and gain returns
   `ALREADY_SETTLED` before any condition write.
3. A second shop completion returns `ALREADY_CONTAINED`.
4. `assertLedgerBalanced` rejects duplicate once keys, so a corrupted journal
   fails closed.
5. Work-order completion keeps `lastMachineId`, so the machinery pass prices
   the final progress tick exactly once.

## Year-boundary assertions (source-derived, not executed)

1. `condition`, `engineHours`, `odometerKm`, `lastServiceEngineHours`,
   `calibrationDays`, `fuelTankL`, `fuelGrade`, `winterDiesel`, `outOfService`,
   `readyTick`, `spill`, `lastFireEventId` are unchanged by day 365 -> day 1.
2. `field.compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`,
   `weedSeedbank`, `seedbedQuality` and `lastTillageYearIndex/Day` persist and
   still price the next harvest.
3. `machineLaidUpForYear` is false in the next year while `layUpProtectionActive`
   is true (F-01-01).
4. `calibrationDays` are absolute ordinals, so the next year's overdue state is
   computed correctly rather than reset.
5. `coldExposureCount` restarts only because its year stamp differs - the
   published annual cap, not healing.

## Not re-probed

- Runtime behaviour of any tool, work order, Night pass or settlement.
- Seed repeats `2` and `3`, the 730-day horizon and `realism_v1` seams.
- Whether a second season reaches a terminal state without a harness fault
  (gate 10 is marked NOT VERIFIABLE at runtime for that reason).

## Deliverable set

README.md, gate-01 through gate-10, causal-chain-matrix.md,
findings-and-fixes.md, verification.md.
