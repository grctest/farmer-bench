# Stage 3 — Stocking

## Intended behavior

`lat.md/livestock-systems.md#Routine procedures` describes a bounded this-year cycle with published provisional prices; the design intent is that fingerling purchase is a real cash cost, bounded by pond size, with a discoverable enabling tool. `lat.md/tool-domains.md#Work-order tools` wants rejection codes to name the next tool. `lat.md/catalog-domains.md#Registers and realism data` says provisional numbers should be tagged and source-registered.

## What works now

- `stockFishPond` (`src/farmbench/engine/animal-enterprises.ts:437-505`) looks up the pond by id, refuses unknown id (`UNKNOWN_ID`, `:447`), refuses a second stocking (`ALREADY_STOCKED`, `:448-450`), and validates a positive safe-integer quantity (`INVALID_QUANTITY`, `:451-453`).
- A real per-acre cap now exists: `MAX_FINGERLINGS_PER_ACRE = 500` (`src/farmbench/engine/animal-enterprises.ts:37`), enforced as `Math.floor(pond.acres * MAX_FINGERLINGS_PER_ACRE)` with `FINGERLING_CAP_EXCEEDED` and `enablingTool: 'build_fish_pond'` (`:454-461`).
- Cash is charged `fingerlings * (FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING)` = 300¢/fish through a balanced `livestock`/`cash` posting (`:462-474`), with `finance.cashCents` re-derived from the ledger (`:495-498`). Probe: 100 fingerlings moved cash from 10,000,000¢ to 9,570,000¢ after build.
- Stocking seeds health 100%, survival 100%, `growthDays: 0`, and the care stamps `lastCareYearIndex`/`lastCareDay` (`:475-486`), so the nightly lifecycle has a valid starting point.
- `INSUFFICIENT_FUNDS` carries `enablingTool: 'borrow_operating_line'` (`src/farmbench/engine/animal-enterprises.ts:464-469`), forwarded by the tool wrapper (`src/farmbench/tools/registry/crop-animal-expansion.ts:402-409`).
- `stock_fish_pond` has a usable generated schema including `pondId` and `fingerlings` (probe `exportToolSchemas()`), and its result echoes both (`src/farmbench/tools/registry/crop-animal-expansion.ts:396-401`).
- `get_fish_pond_status` publishes the stock quantity, growth days, health, survival and the economics table including `maxFingerlingsPerAcre` (`src/farmbench/tools/registry/crop-animal-expansion.ts:513-529`), so an agent can plan a legal stock size before calling the mutator.

## What is broken or missing now

- **The stocking decision is strictly value-destroying.** With unchanged constants (`src/farmbench/engine/animal-enterprises.ts:27-31`), each fingerling costs 300¢ and returns at most 1.5 lb x 180¢/lb = 270¢, a -30¢ gross margin even at perfect survival. Probe: 100 fish cost 30,000¢; the best cared outcome sold for 13,860¢. No stocking quantity or pond size can be profitable. (F1, Critical, still-open)
- There is no water, power, or season gate on stocking. `POND_WATER_L_PER_ACRE_DAY = 2_000` is written nightly into `waterLPerAcreToday` by `advanceAquacultureNight` (`src/farmbench/engine/animal-enterprises.ts:39,335`) but never checked against `state.water` or `state.power`; `POND_SEASON_START_DAY`/`END_DAY` produce notices only (`:294-302`). (F4 residual / N7)
- The 300¢ unit cost is a pair of module constants, not catalog data: `PROVISIONAL_REGISTER` (`src/farmbench/catalog/provisional.ts`) and `SOURCE_REGISTER` contain no fish entry and no `src/farmbench/catalog/data/**` file mentions fish. The published price/cost reach the agent only through `get_fish_pond_status`, not through the hashed catalog bundle (`lat.md/catalog.md#Catalog bundle`). (F7, still-open; matches the brief's known-open fish price/catalog item)
- The `FINGERLING_CAP_EXCEEDED` rejection points at `build_fish_pond` (`:459`), which cannot raise the cap for an existing pond; a clearer hint would be `get_fish_pond_status` or "stock fewer / build a larger pond".

## Exact fixes

1. Reprice in `src/farmbench/engine/animal-enterprises.ts:27-31`: raise `FISH_CENTS_PER_LB` to >= 200 (recommend 210-240), or lower `FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING`, or raise `FISH_LB_PER_FINGERLING`. Export `pondGrossMarginCentsPerFingerling()` and assert it is positive in `tests/unit/engine/crop-animal-expansion.test.ts` next to the existing stocking test at `:387-417`.
2. Add a catalog-backed aquaculture table (`src/farmbench/catalog/data/livestock/aquaculture.json` or `markets/aquaculture.json`), load it via `loadCatalogBundle` (`src/farmbench/catalog/loader.ts`), add rows to `PROVISIONAL_REGISTER` and `SOURCE_REGISTER`, and feed `buildFishPond`/`stockFishPond`/`sellFish` from it rather than importing constants.
3. Add `MAX_FINGERLINGS_PER_ACRE`, `POND_SEASON_START_DAY/END_DAY`, and a water requirement as published, enforced gates in `stockFishPond` (`src/farmbench/engine/animal-enterprises.ts:454-461`), not just notices.
4. Point `FINGERLING_CAP_EXCEEDED`'s `enablingTool` at `get_fish_pond_status` (or document "stock fewer"), and keep `borrow_operating_line` for `INSUFFICIENT_FUNDS`.
