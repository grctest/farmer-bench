# Stage 4 — Bedding

The question: does `WINTER_BEDDING_MULTIPLIER` raise bedding consumption and can the agent allocate it? **No.** The 1.5× winter bedding peak is computed into a `WinterRation` field that no production code reads; the live tick hardcodes a 0.5 kg/head/day draw for poultry only. Bedding is a real ledger posting, but it is not a winter lever.

## What works

- `WINTER_BEDDING_MULTIPLIER = 1.5` is defined with the comment "Winter bedding multiplier on `dailyBeddingKg` (demand peaks in winter)" (`src/farmbench/engine/grazing.ts:104-105`). [[lat.md/livestock-systems#Nutrition and growth]]
- `winterRationForHousing` computes `beddingKgPerHeadDay = dailyBeddingKg(1) * (winterActive ? WINTER_BEDDING_MULTIPLIER : 1)` and returns it in the `WinterRation` (`grazing.ts:465-466,397-398,471`). `dailyBeddingKg(head, kgPerHead = 0.5)` is a pure helper (`src/farmbench/engine/housing-grazing.ts:179-188`). At 1.5× the implied winter rate is 0.75 kg/head/day.
- **A real bedding consumption path exists.** The live `createLivestockSystem` nightly tick computes `BEDDING_KG_PER_HEAD_DAY = 0.5`, sums `ceil(head * 0.5 / 4)` over layer/broiler herds, consumes `straw-bedding` kg lots FIFO from inventory, and posts `postBedding` (a `bedding` debit / `inventory` credit) when value is taken (`src/farmbench/engine/livestock.ts:342-412`; helper `postBedding` at `src/farmbench/engine/livestock-nutrition.ts:687-697`). A nightly shortfall posts a `BEDDING_SHORT` notice (`livestock.ts:415-424`).
- Dry bedding is *used* elsewhere: `herdDiscipline`'s cold-wet block treats bedding as dry when `care.lastBedding*` is within 7 days (`src/farmbench/engine/livestock-husbandry.ts:289-312`), so the bedding husbandry task has a real welfare/settlement consequence. A `manage_forage`/`plant_intercrop` companion can also supply straw-bedding inventory through ordinary input/lot paths. [[lat.md/livestock-systems#Welfare and husbandry]]

## What is broken or missing for an AI agent

- **F-02 — the winter multiplier is dead data.** Caller trace for `beddingKgPerHeadDay`: defined and returned at `grazing.ts:465-466,471`, but **no other file or symbol reads it** (grep across `src/farmbench/**/*.ts`). `dailyBeddingKg(` has exactly one call site — that same line (`grazing.ts:466`). Neither `winterRationForHousing` caller consumes the bedding field: the Night call reads only `hayKgPerHeadDay + silageKgPerHeadDay` (`livestock-tick.ts:621-624`) and the forage-coverage call reads the same two fields (`livestock-nutrition.ts:45-46`). So winter never raises actual bedding draw.
- **Live bedding ignores ruminants and winter.** `livestock.ts:346-354` filters to `layer`/`broiler` only and hardcodes 0.5 kg/head/day; a beef cow, dairy cow, sheep or feedlot herd consumes **no** bedding at all, in summer or winter. The comment at `livestock.ts:342` still calls 0.5 kg/head/day "provisional", and the note at `housing-grazing.ts:2-7` wrongly claims `dailyBeddingKg` is wired to this tick — it is not; the tick does not call it.
- **No bedding allocation tool or view.** There is no `manage_bedding`, no `beddingDaysRemaining`, and no housing state field for bedding stock. `HerdObservation` has no bedding field (`src/farmbench/engine/observe.ts:193-210`). The only agent action is buying `straw-bedding` through generic input/lot tools; there is no enabling-tool hint tying a bedding notice to a purchase.
- **Dryness is a timestamp, not a quantity.** Cold-wet protection keys off `care.lastBeddingDay <= 7 days` (`livestock-husbandry.ts:301-303`), not kilograms actually available. An agent can "refresh" the timestamp without stocking bedding, and the winter multiplier would not change the outcome even if it were live.

## How to fix

1. Replace the hardcoded constant in `createLivestockSystem` (`livestock.ts:345-354`) with a call to `winterRationForHousing` per herd (using the same `winterActive` seam as the tick) and sum `beddingKgPerHeadDay * head / 4` over **all** housed species, retaining the FIFO `straw-bedding` consumption and `postBedding` posting at `:382-412`. Add a `WINTER_BEDDING_SHORT` notice when a winter herd's bedding run-out is projected.
2. Add `beddingKgPerHeadDay`, `beddingDaysRemaining` and winter-active status to `manage_livestock action=reserves` (`registry-livestock-depth.ts:151-176`) and to `HerdObservation` (`observe.ts:193-210`), sourced from `reserveQualityReport`/the new winter-ration read.
3. Make `beddingDry` derive from an actual bedding inventory balance as well as the care timestamp (`livestock-husbandry.ts:301-303`), so buying and refreshing bedding are both consequential.
4. Add a seeded test: a sheep herd on day 350 with 100 head must consume `ceil(100 * 0.75 / 4)` kg of straw-bedding per tick, and a naive 0.5-rate run must lose more condition in the cold-wet block.

## Evidence

Source-verified: `grazing.ts:104-105,397-398,465-475`; `housing-grazing.ts:2-7,179-188`; `livestock-nutrition.ts:687-697`; `livestock.ts:342-424`; `livestock-tick.ts:621-624`; `livestock-nutrition.ts:38-47`; `livestock-husbandry.ts:289-312`; `observe.ts:193-210`; `input-schema-fallbacks.json` (no bedding tool). Runtime probe unavailable (environment EIO), see folder README.
