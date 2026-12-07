# Stages 5-8: operation, wear/breakdown, repair, winter/storm

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 5 Operation | `dry_batch` (`lotId`, `targetMoisturePct`, `availableHours`, optional `structureId`) | storage domain | `storage.ts#dryBatch` (793) | dries accepted bu, shrink, fuel | n/a | lot moisture/quantity/value | plan `overflowBu` | storage + fuel debit | `drying.ts#planDryerBatch` (713) | source-verified |
| 5 Cap | engine-owned bushel ceiling | always | `planDryerBatch` (742-745) | acceptedBu bounded | n/a | `availableHours` echoed | overflow disclosed | n/a | `drying.ts#MAX_DRYER_BUSHELS_PER_CALL` (64) | source-verified |
| 5 Fuel | `dry_batch` | storage domain | `dryBatch` (982-1010) | fuel cost only if persisted dryer | n/a | `fuelGallonsAvailable` | `NO_DRYER_FUEL` | `fuel_expense`/`cash` | `storage.ts#dryerFuelCostCents` (389) | source-verified |
| 6 Wear | none | n/a | none | none | none | `conditionPct` read-only (`storage.ts:395-401`) | none | none | `state/types.ts#DryerAssetState` (539) | source-verified (absent) |
| 7 Repair | `repair_dryer` referenced | no registered tool | `serviceDryer` helper only (`infrastructure-assets.ts:2514`) | restores condition 100 | none | n/a | `enablingTool: 'repair_dryer'` (`storage.ts:857`) | repairs debit 15000c | `infrastructure-assets.ts#serviceDryer` (2514) | source-verified (unwired) |
| 8 Winter | ambient -> equilibrium | storage air | `storageAirForDay` (276) | moisture target | Night aerate? | `aerationEquilibriumTargetPct` | n/a | fan cost | `drying.ts#aerationEquilibriumMoisturePct` (809) | source-verified |
| 8 Storm | event damage | infrastructure | `applyStructureWeatherDamage` (1233) | n/a to dryer asset | event | n/a | notice | NAV | `infrastructure-assets.ts` | source-verified (does not reach `state.dryer`) |

## Trace notes

**Stage 5 - operation and capacity (functional).** `planDryerBatch` caps the operating
window with an engine-owned ceiling `MAX_DRYER_BUSHELS_PER_CALL = 500 * 10`
(`drying.ts:64-65,742-749`), so a caller cannot dry an unbounded lot by passing a huge
`availableHours`. Hours = acceptedBu / capacity (`drying.ts:751`); fuel = acceptedBu x
points x rate (`drying.ts:638-670`). Overflow is disclosed, never silently dropped.

**Stage 6 - wear and breakdown (not functional).** `dryerIsServiced` reads
`outOfService`/`conditionPct` (`storage.ts:395-401`), but nothing ever writes them - there
is no Night dryer wear/hazard pass and no service work order for the dryer. A dryer, once
present, would never degrade.

**Stage 7 - repair and parts (unwired).** `serviceDryer` exists and posts one balanced
15000c `repairs`/`cash` pair, restoring `conditionPct` to 100 (`infrastructure-assets.ts:2374,2514-2565`).
But it has **no tool caller**, and the `DRYER_BROKEN` refusal names `repair_dryer`
(`storage.ts:850-861`) which is not a registered tool. A helper with no live caller is not
an implemented recovery loop; the agent is pointed at a tool that cannot be found.

**Stage 8 - winter and cold (partial).** Ambient weather reaches the aeration equilibrium
(`storageAirForDay`), and caller air overrides are ignored (`storage-logistics.ts:271-310`).
`applyStructureWeatherDamage` operates on structures and infrastructure assets, not on
`state.dryer`, so a storm cannot damage the dryer asset as modeled.
