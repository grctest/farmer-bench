# Stage 3 - Drying authority

`dryGrainLot` conserves dry matter, writes a bounded moisture reduction and records the fee it charged; the `dry_batch` tool posts that fee and fuel once behind batch once keys.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `manage_storage` action `dry_batch` (storage domain) | source-verified `src/farmbench/tools/registry/storage.ts:1073-1705` |
| Engine | `dryGrainLot` | source-verified `src/farmbench/engine/drying.ts:783-940` |
| Moisture reduction | `estimateDrying` shrink with dry-matter conservation | source-verified `drying.ts:473-540`, `:800-812` |
| Grade write | `grainGradeAfterDrying` from the new moisture | source-verified `drying.ts:851-864`, `storage.ts:1323-1345` |
| Fee record | `dryingFeePaidCents` accumulates the charged fee | source-verified `drying.ts:813-864` |
| Batch record | `recordFinishedDryingBatch`, batch id from lot/day/tick/moistures | source-verified `storage.ts:1109-1147`, `drying.ts:306-335` |
| Fee once key | `dryerBatchFeeOnceKey(batchId)` | source-verified `storage.ts:1385-1405`, `:1416-1443` |
| Fuel once key | `dryerBatchOnceKey(batchId)` | source-verified `storage.ts:1419-1428` |
| Fuel consumption | `withDryerFuelBurned`; `NO_DRYER_FUEL` names `manage_storage` action `refuel_dryer` | source-verified `storage.ts:1348-1362`, `:1429-1440` |
| Capacity plan | `planDryerBatch`, engine-owned rate and air temperature | source-verified `storage.ts:1237-1262` |
| Caller knobs | `targetMoisturePct` accepted; capacity/fuel/rate/temp/exposure echoed ignored | source-verified `storage.ts:1213-1235` |
| Cash | from the posted ledger balance | source-verified `storage.ts:1432-1441` |
| Night dryer | automation Night settles batches through the same engine | source-verified `src/farmbench/engine/automation-effects.ts:466-560` |

## Trace

`manage_storage dry_batch` -> lot and haul-reservation gates
(`storage.ts:1149-1172`) -> profile and persisted dryer gates (`:1173-1213`)
-> target and rate from the catalog (`:1213-1218`) -> `planDryerBatch`
(`:1237-1262`) -> `dryGrainLot` (`:1323`) -> batch record (`:1360-1372`)
-> once-key replay gate (`:1373-1380`) -> fee and fuel ledger (`:1381-1428`)
-> lot, dryer and queue written (`:1430-1447`). The overflow path dries only the
accepted bushels, merges the wet remainder back into one lot at the blended
moisture and returns `CAPACITY_EXCEEDED` with the charged partial batch.

## Gates

- Exposed: **pass** - one action under `manage_storage`.
- Reachable: **pass** - wet bushel lot, serviced dryer, fuel and cash.
- Executed: **pass** - work is charged once per batch id; a replay returns
  `OK` with `replayed: true`.
- Effective: **pass** - moisture and grade are rewritten from the engine estimate;
  heat damage is bounded and stamped.
- Observable: **pass** - batch id, estimate, cost, fuel, ignored args in the result.
- Durable: **pass** - batch queue and dryer fuel persist; the fee stamp rides the lot.
- Economical caveat (F2): `dryingFeePaidCents` is credited against the elevator
  drying fee only at the elevator outlet (`logistics.ts:1643-1665`), not at spot
  (`markets-tool-sell-spot.ts:473-545`) or forward delivery
  (`marketing-contracts.ts:1243-1269`), so an already-dried lot can be billed
  drying again on those paths.
