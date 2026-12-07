# Stage 4 — Drying

Do `estimateDrying` / `dryerBatchFuelGallons` burn fuel to hit target moisture?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `manage_storage` drying action |
| Reachable | Yes | `storage.ts:930-999` |
| Executed | Yes | `dryGrainLot` → `estimateDrying` → `dryerBatchFuelGallons` (`drying.ts:450-499`, `144-193`, `651-670`) |
| Effective | Yes | moisture rewritten to target, shrink applied (`drying.ts:486-499`) |
| Observable | Yes | estimate fields returned (`storage.ts:1200-1223`) |
| Settled/durable | Partial | fuel cost is `0` when no persisted dryer (`storage.ts:998-999`) |
| Repeatable/economical | Partial | depends on persisted dryer fuel |

## Trace

- `estimateDrying` computes shrink `qty*(100-m)/(100-target)`, hours and `fuelGallons`
  (`drying.ts:157-192`).
- `dryerBatchFuelGallons = qty * points * rate` (`drying.ts:643-670`).
- Tool settlement: `fuelCostCents = persistedDryer === undefined ? 0 : dryerFuelCostCents(fuelGallons)`
  (`storage.ts:998-999`); it also refuses when the persisted dryer lacks fuel (`storage.ts:983-996`).

## What works

Drying mutates moisture and shrinks bushels, and when a persisted dryer exists it checks fuel availability
and prices the fuel.

## What is broken or missing

Without a persisted dryer the fuel cost is silently zero even though `estimateDrying` reports a
non-zero `fuelGallons` (`storage.ts:998-999` vs `drying.ts:167-173`). The agent can dry for free by
not having a dryer, which inverts the intended economics. See F-52-M1.

## Fix

Either require a persisted dryer for the drying action (refuse with an enabling tool), or charge the
catalog fuel rate when `persistedDryer` is undefined instead of `0`.

## Source symbols

`src/farmbench/engine/drying.ts#estimateDrying`,
`src/farmbench/engine/drying.ts#dryerBatchFuelGallons`,
`src/farmbench/tools/registry/storage.ts:983-999`. Evidence class: source-verified.
