# Stage 1 — Orientation

Does `buildObservation` surface machine condition, book value and resale estimate before a sale?

## What the docs promise

- `lat.md/machinery-labor.md` (Machinery wear): each machine carries a stable
  `fullConditionValueCents` basis; resale value scales from that basis.
- `lat.md/machinery-labor.md` (Acquisition and auctions): `sellMachine` moves
  ownership.
- `lat.md/scoring.md` (NAV and outcomes): the machinery NAV bucket reads the
  persisted `resaleValueCents` through `withRecomputedResale`.

## What the code does

Three pre-sale surfaces exist:

1. **`get_observation` → `sales.assetSales.machines`**
   (`src/farmbench/engine/observe-views.ts:2793-2804`) publishes per machine
   `machineId`, `quoteCents` (`realisticResaleValueCents`), `bookCents`
   (`machineBookValueCents(machine)` **without** the equipment ledger balance)
   and `enablingTool: 'sell_machine'`. It is capped at
   `SALES_SLICE_LIMIT = 4` (`src/farmbench/engine/observe-views-slices.ts:109`)
   and carries **no condition**.
2. **`get_observation` → `infrastructure.machines`**
   (`src/farmbench/engine/observe-views.ts:4002`) publishes `condition`,
   `grounded`, `available`, `laidUp`, `readyTick` for **all** machines, no money.
3. **`get_machinery_status`**
   (`src/farmbench/tools/registry/machinery.ts:645`) publishes the full
   money/condition row: `condition`, `engineHours`, `resaleValueCents`,
   `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`,
   `conditionAtResaleCents`, `estimatedAgeYears`.

## Live-caller chain

`get_observation` tool → `buildObservation` → `observe-views` asset-sales slice
(`observe-views.ts:2793`) → `realisticResaleValueCents` / `machineBookValueCents`
(`src/farmbench/engine/machinery.ts:569`, `:1996`); and `get_machinery_status`
tool → `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:645`)
→ the same helpers.

## Probe (`--seed 1`, fixed, tick 0)

- `get_observation`: `sales.assetSales.machines` returned **4 of 10** opening
  machines (`chisel_plow_12ft`, `combine_class7`, `corn_header_8row`,
  `field_cultivator_15ft`) with `quoteCents`, `bookCents`,
  `enablingTool: "sell_machine"`; no condition.
- `get_observation`: `infrastructure.machines` returned all 10 with `condition`
  (e.g. `utility_tractor_75` condition 65).
- `get_machinery_status`: all 10 with condition and every quote field.
- Sale-slice `bookCents` for `combine_class7` was **9,166,667**, but the same
  machine settles at `bookValueCents = 0` (see stages 3 and 6).

## Verdict

**Partial.** Condition, book basis and resale quote are observable, but only by
combining two tools; the sales slice truncates to 4 rows, omits condition, and
its `bookCents` is a pre-cap basis that `sell_machine` will not use. Evidence:
`runtime-probed` (seed 1) + `source-verified`. See findings F-03, F-05.

