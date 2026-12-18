# Stage 1 — Orientation: does the agent see quantities, units and money before converting?

**Question.** Before any conversion, does the observation surface publish every inventory quantity with its unit and every money field in whole cents?

## What works

- `get_inventory` returns the raw inventory lots (paged by `cursor`/`limit`, cap 200), so each lot's `quantity`, `unit` and `valueCents` are visible: `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_inventory` entry at lines 418-445) → `optionalPage(state, input, state.inventory)`.
- The storage slice pairs every lot's quantity with its unit and publishes the root-store readouts in hundredweight: `src/farmbench/engine/observe-views-slices.ts#grainStorageView` lines 99-199 (`qty`/`unit` at 192-196, `usedCwt`/`freeCwt`/`capacityCwt` at 111-144).
- Graded post-harvest lots are surfaced with quantity, unit, value and dated shelf life: `src/farmbench/engine/observe-views.ts` lines 5842-5898 (`quantity` 5888, `unit` 5889, `valueCents` 5890).
- Money fields are consistently named in cents and sourced from state: `Observation.finance.cashCents`/`debtCents`/`operatingLineCents` (`src/farmbench/engine/observe.ts` lines 2806-2818), `cashFlow.payableCents` (2792-2798), and the day-posting activity slice.
- `buildObservation` is the single builder reached from `invokeTool('get_observation')` in `src/farmbench/runner/dispatcher.ts#invokeToolCore`; it is a read-only projection, so orientation cannot mutate the farm.

## What is broken or missing

1. **`pendingInputs` quantities have no unit** (Low, L4). `Observation.pendingInputs` is `{ productId, quantity, dueDay, dueYearIndex }` with no `unit` (`src/farmbench/engine/observe.ts` lines 2799-2805), while every other quantity slice pairs a unit. An agent must guess the unit from the product id before it can compare the pending delivery with inventory.
2. **Fractional quantities are shown without a precision or sale-precision disclosure** (High-adjacent; see H2). A lot can read `quantity: 9.7, unit: 'cwt'` (`observe-views-slices.ts` line 195), but nothing in the observation says that `sell_spot` will refuse a non-integer cwt quantity. The number is visible; the constraint on using it is not.
3. **The storage slice is bounded** (`MAX_STORAGE_SLICE_ROWS`, `SALES_SLICE_LIMIT`), so on a long season dust lots and graded lots can crowd real lots out of the slice. The full inventory remains available through `get_inventory`, so this is a visibility ordering gap, not a dead end.

## Fix

- Add `unit` (and `productId`-derived precision) to `pendingInputs` in `buildObservation`.
- Publish a per-lot `salePrecision: 'whole' | 'continuous'` (or the unit list) on storage/graded lot rows, derived from the same table `assertSaleAmounts` uses, so the agent sees the constraint before calling a sale.
- Keep the full `get_inventory` read as the authority; make the bounded slice sort by value or recency so dust lots cannot displace live lots.
