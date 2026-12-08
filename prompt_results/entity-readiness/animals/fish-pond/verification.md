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

## Enhancement pass

Re-read every report file and re-derived the material claims from current source; no runtime probe (not authorized; runtime not re-probed).

Re-verified (source-verified):

- FP-F01: season day 60-330 (`lifecycle-chains.ts:318-322,356-357`) = 270 days vs `FISH_GROWTH_DAYS` 120 (`animal-enterprises.ts:55`) - the grow-out fits.
- FP-F04: water shortage -> `resourceStress` -> health/mortality (`animal-enterprises.ts:893-935`); ration over/under -> health/growth (`:907-943`); persisted and observable (`:963-975,1049-1099`).
- FP-F03: residue persisted at harvest (`:118-119,1453-1459`), invariant-checked (`state/invariants-extra.ts:234-235`), no credit consumer -> safe exclusion.
- NEW-01: survival floor `Math.max(40, ...)` at `animal-enterprises.ts:925-927` with count derived from the ratio (`:929-935`).
- NEW-02: `stockFishPond` clears only matured fields (`:1267-1282`), keeping residue and worst-night stamps.
- Supporting claims re-read: pond constants and grades (`:52-145`), drought/delivery (`:465-519`), harvest grade and lot (`:1345-1399`), sale outlet (`:1558-1671`), tool chain (`lifecycle-chains.ts:318-353`).

Not re-verifiable from source: second-cycle durability, profitability, and any dispatcher path (no probe).

Grep/read queries used: `POND_SEASON_START_DAY|POND_SEASON_END_DAY|AQUACULTURE_SEASON_CHAIN`, `residueLb`, `settledLotPriceCents`, `walk_guardian_dogs` (care-task cross-check), `workerAvailable`; direct reads of `animal-enterprises.ts`, `lifecycle-chains.ts`, `market-sale-paths.ts`, `care.ts`.

Evidence-class summary: all enhancement claims source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical.
