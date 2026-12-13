# Stage 7 - Dry-versus-wet choice under `--seed 1`

## What the loop needs

Both routes must settle real cash, and the choice must be a genuine trade-off rather than one route being a notice. The prompt asks for a fixed-seed comparison; the rerun rules forbid running dispatcher probes, so this stage is a **source-level comparison and the runtime outcome is not re-probed**.

## Source-level comparison (corn, catalog values)

Catalog (`src/farmbench/catalog/data/grain-handling.json`, corn): drying gate 15%, severe 22%, shrink 1.3-1.4 %/point (mid 1.35), drying fee 4-8 c/bu/point (mid 6).

Starting from 1,000 bu at 20% moisture, 500 c/bu quote:

- **Sell wet at `settle_elevator`:** shrink = 5 pts x 1.35% = 6.75% -> 932.5 paid bu. Drying fee = 1,000 bu x 8 c x 5 pts = 40,000 c (the hard-coded rate; 30,000 c at the midpoint). Cash = 932.5 x 500 - 40,000 = 426,250 c. *Arithmetic from source constants; not probed.*
- **Dry at home, then sell:** `estimateDrying` gives 1,000 x 80/85 = 941.2 bu at 15%. Fee at 6 c/point x 1,000 bu = 30,000 c, plus fuel (`dryerFuelCostCents`) and the dryer's 500 bu/h x 10 h capacity. Cash = 941.2 x 500 - 30,000 - fuel. *Arithmetic from source constants; not probed.*
- **Grade note:** a lot harvested above the grade ceiling is graded `high moisture` and takes the 12% haircut (`src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`) on top of shrink and drying. After drying it may regrade to `US No. 1/2` via `grainGradeAfterDrying`, worth far more than the 12% - this is the main upside of drying.

## What works

- Both routes have live cash settlement: wet through `sell_spot`/`settle_elevator`, dry through `manage_storage dry_batch` then a sale.
- Drying has a real capacity limit (`PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` x available hours) and a real fuel cost, so it is not free.
- Drying regrades `high moisture` lots, which is the intended economic reason to dry.

## What is broken or missing

- The comparison is not computable in one place and, because of F-14-03, the wet-route drying fee the agent is quoted by the ranking preview is not the fee `settle_elevator` charges.
- The 12% `high moisture` grade haircut stacks with shrink and drying, so moisture is docked on three axes (F-14-09). Whether that is intended is not documented in `lat.md/crops.md`.

## Fix

Ship the Stage 4 `compare` action so both routes quote from one formula. Document in `lat.md/crops.md` whether the `high moisture` grade haircut is meant to stack with shrink/drying; if not, `grainGradeAfterDrying` should be applied before the grade table read (or `high moisture` removed from `GRADE_DISCOUNTS`).
