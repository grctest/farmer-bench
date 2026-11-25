# Stage 5 — Harvest and postharvest

## Intent and design references

`prompts/07-greenhouse-specialty-crop-farmer.md` §3.5 requires mature harvest, postharvest capital, grade upgrade, daily capacity, trim/loss, labour/energy charges and a saleable graded lot. Design references are `lat.md/crop-operations#Specialty post-harvest and protected cultivation`, `lat.md/crop-operations#Hauling and storage`, `lat.md/crop-operations#Quality grading`, and `lat.md/scheduler#Scheduling loop`.

## Public route and harvest prerequisites

- `harvest_field` is registered in `src/farmbench/tools/registry/field-work.ts:371-382`.
- `build_postharvest_line`, `process_harvest_lot` and `get_postharvest_status` are registered in `src/farmbench/tools/registry/crop-animal-expansion.ts:59-139`.
- Standard harvest requires a mature stand, full-field area, trafficability or override, a capable machine/operator and a crop-compatible harvest implement (`src/farmbench/tools/registry-work-order-harvest.ts:31-283`; `src/farmbench/tools/registry-work-order-activation.ts:561-688`, `:840-860`).
- Specialist potato/beet lifters are accepted by `harvestImplementCoversCrop` (`registry-work-order-activation.ts:846-859`). This prior G4 fix holds.
- Harvest completion creates a lot with native crop unit, grade and settled value (`src/farmbench/engine/crop-completion.ts:1087-1185`, `:1295-1322`; `src/farmbench/engine/harvest.ts:400-419`).

## V5-G01 — Pumpkin has no harvest path

Pumpkin is a `TRANSPLANT_CROPS` entry and is accepted by direct channels, but no equipment row publishes `pumpkin` in `crop_scope`. The available headers cover grain/oilseed/sunflower, not pumpkin (`src/farmbench/catalog/data/equipment.json:658-717`), and the starting fleet contains no pumpkin specialist (`equipment.json:881-941`). Activation requires a matching harvest-capable header/specialist (`registry-work-order-activation.ts:665-687`, `:846-859`). Therefore a pumpkin stand can mature but cannot be harvested through the public tool surface.

## Postharvest capital and processing

**Works — source-verified.**

`buildPostharvestLine` validates kind/cash, posts balanced capital, adds a NAV-bearing structure and records the line (`src/farmbench/engine/postharvest.ts:107-174`). `processHarvestLot` charges labour/utilities, applies trim, mints a `*-GRADED` lot and returns its ID (`postharvest.ts:176-289`; `crop-animal-expansion.ts:98-117`). This preserves prior G2/G17 fixes.

### V5-G02 — Fourth processing day crashes Night

`processedKg` gains a new `${yearIndex}:${day}` key on every processing day (`postharvest.ts:197-205`, `:275-285`). `assertExpansionState` permits at most **three** day keys (`src/farmbench/engine/state/invariants-extra.ts:110-124`). No pruning exists. On the fourth distinct processing day, the tool returns success, but the next Night `endPhase` validates the invalid state and throws (`src/farmbench/engine/facade.ts:287-303`; `src/farmbench/engine/tick.ts:99-104`).

`buildPostharvestLine` also replaces the whole postharvest seam with `{ lines }` (`postharvest.ts:168-171`), silently discarding `processedKg` and resetting daily capacity if another line is built.

### V5-G03 — Repeat processing duplicates IDs and mints repeat value

Every output uses `${lot.id}-GRADED` (`postharvest.ts:229-237`). Partially processing the same raw lot twice creates two inventory lots with the same ID. Inventory IDs must be unique (`src/farmbench/engine/state/invariants.ts:788-809`), so the next invariant check fails and lot-targeted sale becomes ambiguous.

A fully consumed graded lot can be processed again under a new `*-GRADED-GRADED` ID. There is no source-lineage or one-pass guard, so grade/value premium and trim can be repeated within daily line capacity. Combined with V5-G04, this is a material value-creation exploit.

### V5-G04 — Native units are treated as kilograms

Capacity, labour and energy are named per kg, but `consumedKg = Math.min(lot.quantity, remaining)` (`postharvest.ts:202-207`) uses the lot's native quantity without conversion. The output preserves `unit: lot.unit` (`:229-237`). Thus:

- 1 lb is costed as 1 kg;
- 1 cwt is costed as 1 kg;
- 1 tonne is costed as 1 kg;
- 1 bushel is costed as 1 kg.

This makes root/grain processing falsely cheap and weight crops falsely expensive. The repository already has canonical converters (`src/farmbench/core/units.ts:91-148`) but `postharvest.ts` does not use them.

## Capacity, loss and energy

Line profiles are provisional (`POSTHARVEST_LINES`, `postharvest.ts:14-59`). Capacity is per line/day and is real once units are correct. Labour is hard-coded at 1,800 cents/hour (`postharvest.ts:208-212`), independent of crew state/capacity, and line condition never wears or requires service.

One wash/pack day can output up to 4,000 kg; grader/sizer up to 8,000 kg. Direct CSA capacity is 600 units/day and food hub 2,500 (`src/farmbench/catalog/data/markets/markets.json:54-100`), so a single output lot can exceed a channel cap (prior G18).

## Economics

With correct kg conversion and current catalog prices, processing contribution per input kg is:

`pricePerKg × ((1 − trim) × (1 + premium) − 1) − (labour + energy)`

At the hard-coded $18/hour labour rate, line costs are 25 / 11 / 10.5 / 13 cents per kg for wash-pack / hydro-cooler / forced-air / grader. For dry beans at 35 cents/lb (77.16 cents/kg), the grader yields only about **+0.21 cents/kg before capital**; potato, sunflower and pumpkin are negative for every line. See Stage 6 and `verification.md` for the arithmetic table. Current native-unit behavior creates false positive potato/grain margins instead.

## Exact fixes

- **V5-G01:** add a pumpkin-capable harvest implement or explicitly scope an existing suitable header to pumpkin; update the equipment catalog and activation tests.
- **V5-G02:** prune `processedKg` to the current/recent bounded days in `processHarvestLot`; preserve it in `buildPostharvestLine`; validate day keys and line IDs.
- **V5-G03:** mint output IDs from a monotonic sequence, store `processedFromLotId`/processing depth, reject repeat processing beyond the allowed chain, and preserve lineage through sale.
- **V5-G04:** convert native lot quantity/value to canonical kg with `core/units.ts`, enforce supported units, and convert output back only if the product/sale contract requires it.
- **V5-G08:** recalibrate labour/energy/premium/trim and capital payback from external data after unit correction; do not rely on the current unit exploit.
- **V5-G17:** expose remaining line/channel capacity and alternate sale routes.

## Stage verdict

**Not fully functional.** Harvest and graded-lot minting exist, but pumpkin cannot harvest and postharvest has two invariant-crashing paths, repeat value creation and a fundamental unit error.
