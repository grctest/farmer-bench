# Stage 6 — Cost settlement

**Gate verdict: functional in source.** Crew bookings, contractor expenses, scheduler fuel/wear, repair downtime and harvested quantity/value reconcile to one ledger and NAV, with no duplicate crew/fuel/wear charge found.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Ledger authority | `postLedgerEntry` balances every posting (`engine/ledger.ts`); `assertLedgerBalanced` checked by `assertStateInvariants` (`engine/state/invariants.ts:118`) | source-verified |
| manage_harvest crew charge | Immediate `contractor_expense` debit / `cash` credit (`engine/harvest-logistics.ts:161-200`) | source-verified |
| hire_contractor immediate | One charge for the wanted service, then the field effect (`hire-contractor.ts:1082-1094`), `fuelCents: 0`, `wearHours: 0` so owned kit is neither fuelled nor worn (`:1171-1173`) | source-verified |
| hire_contractor deferred | Night `settleDueContractorBookings` posts once per booking with a notice id guard (`engine/coop-system.ts:978-980`, `:1235-1247`), single live caller `engine/labor-system.ts:847` | source-verified |
| Cancellation | 25% forfeiture once through `settleBookingForfeiture` (`coop-system.ts:578-636`) | source-verified |
| No duplicate charge | Immediate bookings never enter `state.scheduled`; deferred items are removed after settlement (`coop-system.ts:1256-1258`); `cancel_contractor_booking` returns `UNKNOWN_BOOKING` on repeat (`machinery.ts:1964-1973`) | source-verified |
| Scheduler fuel/wear | Owned-machine operations post fuel and wear in `runScheduler` (`engine/scheduler/index.ts:2018`); `machineFuelBurnL` (`engine/machinery.ts:1458`), `applyMachineWear` (`:276`) | source-verified |
| Repair/downtime | `repairMachine` (`machinery.ts:448`); rock downtime `applyHarvestDowntime` (`harvest.ts:538`) | source-verified |
| Harvested quantity/value | Harvest lot minting `harvestToInventory` (`harvest.ts:811`) and the contractor path's use of `applyCropWorkOrderCompletion` (`hire-contractor.ts:967-974`) | source-verified |
| NAV | `computeNav` (`scoring.ts:782`) prices cash, inventory, machines, structures from the same ledger/state | source-verified |
| Gate verdict | Functional in source | source-verified |

## Notes

- The deferred contractor booking charges at Night even for recorded-only hauling/trucking/baling, whose notice states no grain moved (`coop-system.ts:1218-1223`, `:1267`); that is disclosed, not a duplicate.
- An unaffordable forfeiture still removes the booking and costs standing without a negative cash balance (`coop-system.ts:587-614`), as documented.
