# Verification - fish pond

## Method

Source-first audit of the current tree. Verified in this session:

- `POND_CAPITAL_CENTS_PER_ACRE = 400_000`, `FINGERLING_COST_CENTS = 200`, `FISH_FEED_CENTS_PER_FINGERLING = 100`, `FISH_GROWTH_DAYS = 120`, `FISH_LB_PER_FINGERLING = 1.5`, `FISH_CENTS_PER_LB = 500`, `MAX_FISH_PONDS = 20`, `MAX_FINGERLINGS_PER_ACRE = 500`, `POND_WATER_L_PER_ACRE_DAY = 2_000`, `FISH_GRADE_MULTIPLIER` (1.1/1.0/0.85), `FISH_GRADE_HEALTH_THRESHOLDS` (`src/farmbench/engine/animal-enterprises.ts`).
- Season chain imported and consumed; in/out-of-season branches.
- Tool chain registered: `build_fish_pond`, `stock_fish_pond`, `create_fish_harvest_work_order`, `harvest_fish_pond`, `sell_fish` (`src/farmbench/tools/registry/crop-animal-expansion.ts`).
- Stocking capacity computed from pond acres.
- Pre-build siting preview via `aquacultureForField` (`src/farmbench/tools/registry/w3-read-tools.ts`).

## Not verified

- Season start/end values and whether the season is at least 120 days (FP-F01).
- The exact mortality/weight response to water and feed quality (FP-F04).
- Post-harvest residue handling (FP-F03).
- Any runtime or economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
