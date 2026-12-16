# Verification - harvest logistics

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `harvestLogisticsToolEntries`, `machineryToolEntries`, `communityToolEntries`, `assignGrainCart`, `bookCustomCrew`, `setStrawFate`, `harvestLogisticsAlerts`, `contractorWeekQuote`, `bookContractor`, `cancellationPenaltyFromCostCents`, `reputationAdjustedContractorCapacityPct`, `settleDueContractorBookings`, `capacityResourcesForState`, `createSchedulerSystem`, `createMachinerySystem`, `machineFuelBurnL`, `applyMachineWear`, `residueKgHaForHarvest`, `applyCropWorkOrderCompletion`, `applyFieldOperationCompletion`, `FieldState`, `adjustReputation`, `buildObservation`, `assertHarvestLogisticsState`, `assertStateInvariants`, `computeNav`, `scoreFarmRun`.
- Read `harvest-logistics.ts` end to end (assignGrainCart, bookCustomCrew, setStrawFate, alerts).
- Confirmed crew bookings gate hand harvest at `registry-work-order-harvest.ts:179` (V33-02 resolved).
- Confirmed carts and straw fate have no production consumers beyond the observation/status surfaces.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -rn "logisticsFor(" src/farmbench --include='*.ts'
grep -rn "strawFate" src/farmbench --include='*.ts'
```
