# Stage 1 - Orientation: lots, grades, cull counts, windrows, duties, food-safety blocks

## Probe

Command (not run in this source-only batch): `bun run farmbench smoke --seed 1`, then a dispatcher session calling `get_inventory`, `get_fields`, `get_waste_status` and `get_market_channels` on a day with a harvested flower lot. Seed 1. No observed ledger delta is claimed.

## Source inspected

- Flower lots and grades: `engine/flower-quality.ts#persistedFlowerSaleGrade` (`:240-254`), `engine/flower-enterprise.ts#flowerEnterpriseBudget` (`:781-800`, counts cull bunches from stamped or snapshot grade).
- Observation: `observe.ts#buildObservation` and the flower enterprise view (`flowerEnterpriseObservation`), combustion/forage readouts in `observe-views.ts`.
- Waste duties: `waste-system.ts#WASTE_DUTY_KINDS` (`:91-103`), `get_waste_status` tool.
- Food-safety blocks: `food-safety.ts#UNSOUND_LOT_GRADES` (`:486-495`), `#lotConsumptionBlock` (`:858-906`).
- Compost windrows: `manure-storage.ts` (`CompostWindrowRecord`, `manureAlerts`).
- Channels: `catalog/data/markets/markets.json` (`florist_direct`, `flower_cull`).

## Assessment

Mostly works: the agent can read flower lots, their persisted grades, cull bunch counts, windrows and duty kinds, and a refusal returns a named code plus an enabling tool. The cull count in `flowerEnterpriseBudget` only reads stamped or snapshot grade, while `persistedFlowerSaleGrade` has a third fallback (`cull` when neither is valid); a lot with no valid grade is counted as sound in the budget but priced as cull at sale. Low (F5). Fix: use `persistedFlowerSaleGrade` in the budget counter.

Runtime: not re-probed.
