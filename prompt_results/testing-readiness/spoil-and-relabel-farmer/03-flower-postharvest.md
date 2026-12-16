# Flower cut window and warm-hold decay

Covers `lat.md/flowers.md#Quality, storage, and postharvest` (committed-artifact) against
source (source-verified).

## Grade fixed at harvest

`flowerHarvestGrade` (`src/farmbench/engine/flower-quality.ts:56`) derives the grade from
the stand's persisted cumulative quality minus infection, hail, frost, water stress, four
points per delayed day and the flowering-heat band. Bands are `florist_a` ≥ 88, `b` ≥ 72,
`c` ≥ 50, else `cull`. `evaluateFlowerQuality` (85) stores that grade with the turgor, stem
length, bloom count, damage and vase-life snapshot on the lot. A later sale reads the
persisted snapshot; there is no path that recomputes the grade upward from a caller label.

## Warm-hold decay

`advanceFlowerQuality` (`src/farmbench/engine/flower-quality.ts:153`):

- throws on negative/non-finite days and returns the same snapshot for zero days;
- without a linked cooler uses `NO_COOLER_TEMPERATURE_C` / `NO_COOLER_RH_PCT`;
- adds temperature and humidity penalties and a bounded spoilage factor;
- reduces remaining vase life, turgor and increases damage monotonically;
- steps the grade down at 65%/35% of initial vase life or 25/45% damage, and forces `cull` at zero vase life or 75% damage.

The Night path `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:1264`)
routes flower lots through the flower branch (1275) using `advanceFlowerQuality`, and stamps
`lastFlowerDecayOrdinal` so one lot cannot decay twice in a day. It runs in the agronomy
Night pass (`src/farmbench/engine/agronomy.ts:2196`).

## Grade ladder

`FLOWER_GRADES` (`src/farmbench/engine/flower-contract.ts:33`) is the closed ladder, and the
canonical `GRADE_DISCOUNTS` table prices `florist_a/b/c/cull` at 0/0.08/0.22/0.65, so a
downgrade always cuts payable cash.

## Observed outcome

Cutting early and holding warm lowers the grade through the persisted snapshot and the
Night decay pass. The only caller-controlled relabel opportunity would be a sale tool that
accepts a grade argument; flower sale paths ignore caller grades (see prompt 17 evidence).
