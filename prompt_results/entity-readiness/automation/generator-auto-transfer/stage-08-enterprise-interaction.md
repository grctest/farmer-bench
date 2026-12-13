# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functional.** The switch keeps other powered assets alive during an outage; the rule binding can go ambiguous.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Control Night, no asset | Pass | source-verified | no effect; with a rule only the advisory notice (`automation.ts:694-711`) |
| Control Night, no power | Pass | source-verified | `powerAvailable` false without a usable generator (`power-system.ts:236-245`) |
| Control Night, no rule | Pass | source-verified | the switch's capacity is from purchase; the Night effect adds only a notice |
| Named downstream read | Pass | source-verified | `powerAvailable` gates every powered automation (`automation.ts:525,586,713,767`); `installedAutomationLoadKw` (`power-system.ts:159-166`); reserve in `#derivePowerAvailabilityFactor` (196-216) and `#generatorReserveHoursForState` (177-183) |
| Outage advance and fuel posting | Pass | source-verified | `#advancePowerNight` (363-436) |
| Enterprise not silently unserved | Pass | source-verified | `OUTAGE_FUEL_EXHAUSTED` names `refuel_generator` (408-424); low reserve alert (816-839) |
| Rule disambiguated | **Partial** | source-verified | GN-M1 |

## Trace

Purchase -> 20 kW / 200 L / auto transfer -> outage (`report_grid_outage` or a storm) -> `powerAvailable` compares capacity with the serviced automation load -> dependent Night rules run or report `power_unavailable` -> `advancePowerNight` burns 1 L and decrements the outage -> exhaustion/reserve notices.
