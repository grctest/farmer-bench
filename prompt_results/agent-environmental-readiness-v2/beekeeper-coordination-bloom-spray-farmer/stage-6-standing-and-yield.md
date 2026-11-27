# Stage 6 — Standing and yield (beekeeper coordination)

**Status: working.** Standing is docked and the bee-hazard yield factor is passed live state, though it is boolean rather than count-based.

## Design intent

`lat.md/community-welfare.md#Community standing` defines complaint-driven standing loss; prompt §3.6 asks whether `beekeeperFallout`, `beeHazardYieldFactor` and `nearestSensitiveNeighbour` are live with real colonies.

## What works

- `beekeeperFallout` (`src/farmbench/engine/apiary-quality.ts:859-875`) returns `standingHit 12` and `feeDockShare 0.25` only for uncoordinated bloom spray with adjacent hives; it is called in both the drift roll (`bees.ts:898-906`) and settlement (`bees.ts:1320-1324`).
- `nearestSensitiveNeighbour(state)` (`community.ts:331`) is used for siting proximity (`bees.ts:835-843`) and label/drift checks (`work-order-label-checks.ts:128`). The catalog includes a `beekeeper` neighbour (`catalog/data/community/neighbours.json:28-38`).
- `recordNeighbourComplaint` docks standing per hit (`bees.ts:1412-1426`), and standing modifies NAV (`scoring.ts:330-341`).
- `beeHazardYieldFactor` (`crop-quality.ts:786-792`, 0.88 when sprayed at bloom with foraging colonies) is applied at harvest settlement in `crop-completion.ts:1054-1070`. `coloniesForaging` is derived from **live** apiary population and active contract colony ids (`:1056-1066`), not a placeholder. This closes the prior "yield debit never lands" gap.

## What is broken / missing

- `coloniesForaging` is a boolean; one colony triggers the full 12% debit, and 100 colonies trigger the same 12%. No gradation by hive count or health.
- The standing hit is conditional on a neighbour of kind `beekeeper` existing (`bees.ts:1408`); otherwise only a notice is produced.
- `bloomSpray` in `crop-completion.ts:1054` is `hasInsecticide && cumulativeQuality < 1`, which can mark any insecticide spray as a bloom spray even outside the flowering stage.

## How to fix

Pass `effectiveHives(state.apiary)` (or a count/health-weighted value) into `beeHazardYieldFactor` and make the factor gradated; fall back to generic community standing when no beekeeper neighbour exists; derive `bloomSpray` from the stand's stage at application time.
