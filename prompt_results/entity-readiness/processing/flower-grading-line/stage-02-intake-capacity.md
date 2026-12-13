# Stage 2 - Intake and capacity

**Prompt claim.** Verify `processValueAddedBatch`/`processHarvestLot`-equivalent logic accepts only fresh bunches from the two flower crops within line capacity, that intake records the source lot, stem quality and cut date, and that an over-capacity or wrong-crop deposit is refused with a specific reason. Confirm a caller cannot forge the grade, quality or quantity at intake, and that a partially filled batch stops at the stored boundary.

**Stage verdict: Partial.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Only flower bunches accepted by the bench | `postharvest.ts:483-485`: `line.kind === 'flower_grading' && !flowerLot` -> `NON_ORNAMENTAL_LOT`; `isFlowerLot` covers `cut_flowers`/`sunflower_flowers` | source-verified | PASS |
| Only the two flower crops | `FLOWER_NET_WEIGHT_LB_PER_BUNCH` has exactly `cut_flowers` and `sunflower_flowers` (`flower-contract.ts:57-62`); `kgToLotUnit` returns undefined for any other product | source-verified | PASS |
| Freshness at intake | no check of vase life, graded shelf life or `gradedSpoiled` - only quantity/unit/line | source-verified | **ABSENT - FG-03/FG-08** |
| Source lot recorded on output | `sourceLotId: lot.id` on the graded lot (`postharvest.ts:596`) | source-verified | PASS |
| Stem quality recorded | `storageQuality: lot.storageQuality` copied when flower (`:589-591`); no new stem-quality measurement at intake | source-verified | PARTIAL |
| Cut date recorded | no cut-date field; only the copied `storedYearIndex`/`storedDay` of the source | source-verified | PARTIAL |
| Capacity enforced | `remaining = capacityKgPerDay - today[lineId]` (`:500-503`, `:493-497`) -> `CAPACITY_EXCEEDED` | source-verified | PASS |
| Wrong crop/unit refused specifically | `NON_ORNAMENTAL_LOT`, `INVALID_UNIT`, `INVALID_QUANTITY` (`:445-452`, `:483-485`, `:505-520`) | source-verified | PASS |
| Caller cannot forge grade | no grade argument is read; output grade from lot state (`:583-587`) | source-verified | PASS |
| Caller cannot forge quality | no quality argument is read; copied from lot | source-verified | PASS |
| Caller cannot forge quantity | no quantity argument; consumed from lot and remaining capacity (`:493-520`) | source-verified | PASS |
| Partial batch stops at the stored boundary | `consumedUnits = kgToLotUnit(min(lotKg, remaining))`; raw remainder kept (`:595-615`) | source-verified | PASS |
| Bunches stay whole | `kgToLotUnit` floors bunch counts (`:276-280`) | source-verified | PASS |
| Capacity unit is bunches | capacity is kg/day (`:94`) | source-verified | **FG-06** |
| Idempotency | no once-key on the pass (`:483-520`, `:565-578`) | source-verified | **FG-12** |

## Trace

`process_harvest_lot {lotId, lineId}` -> `processHarvestLot` -> line/lot/already-worked/crop-share gates (`:441-482`) -> flower crop gate (`:483-485`) -> unit conversion and per-day capacity (`:486-520`) -> kept kg -> unique `-GRADED` id -> output with copied product/unit/grade/storage quality and stamped 7-day shelf life. Because the bunch count is floored after converting kg, a nearly-empty capacity remainder can yield `consumedUnits <= 0` and `CAPACITY_EXCEEDED`, which is the correct stored boundary.

## Findings

- FG-03 (High): an expired graded flower lot is accepted (no freshness gate).
- FG-06 (Medium): capacity is not expressed in the line's natural unit (bunches).
- FG-12 (Low): no idempotency key.
