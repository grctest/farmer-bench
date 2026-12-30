# Stage 1 — Orientation

## Scope

Does `buildObservation` surface engine hours, condition and full-condition value
before a decision?

## Verdict

**Partial — the sale slice is there, the age/condition inputs are not.**

`buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) publishes
`sales.assetSales.machines`, built in
`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`. Each row is
only `{ machineId, quoteCents, bookCents, enablingTool: 'sell_machine' }`:

- `quoteCents` = `realisticResaleValueCents(machine, machine.condition, clock)`
- `bookCents` = `machineBookValueCents(machine)`

Neither `condition`, `engineHours`, `fullConditionValueCents` nor
`estimatedAgeYears` appears in the observation payload. A seed-1 probe of
`get_observation` returned `sales` keys
`[saleableLots, gradeDiscountLadder, assetSales, elevator]`, rows such as
`{"machineId":"chisel_plow_12ft","quoteCents":450000,"bookCents":1000000,
"enablingTool":"sell_machine"}`, and the serialized payload contains no
`engineHours` key.

The age/condition inputs are reachable, but only through a **separate**
`get_machinery_status` call (`src/farmbench/tools/registry/machinery.ts`,
order 43), which publishes `condition`, `engineHours`, `resaleValueCents`,
`fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`,
`estimatedAgeYears` and `conditionAtResaleCents` per machine.

## What works

- Every machine sale row names its enabling tool (`sell_machine`) before a sale.
- The quoted price is engine-derived and live.
- `get_machinery_status` exposes the full age/condition input set once asked.

## What is broken for an agent

- Orienting from `buildObservation` alone shows a sale price with no condition,
  hours or age; a worn machine is indistinguishable from a fresh one without an
  extra tool call.
- `saleQuoteCents` in `get_machinery_status` calls `machineSaleQuoteCents(machine)`
  without `state.clock`, while the observation slice passes the clock. For a
  stamped machine (only `bulk_tank` today) the two readouts disagree.

## Fixes

- Add `condition`, `engineHours`, `fullConditionValueCents`, `estimatedAgeYears`
  and `saleQuoteCents` to the machine rows in
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`.
- Pass `state.clock` into `machineSaleQuoteCents` in the
  `get_machinery_status` handler (`src/farmbench/tools/registry/machinery.ts`).

## Evidence

| Claim | Evidence |
|---|---|
| Observation machine rows are quote/book only | `runtime-probed` (`--seed 1`, `get_observation`) |
| No `engineHours` in observation payload | `runtime-probed` (`--seed 1`) |
| `get_machinery_status` publishes condition/hours/full/age | `runtime-probed` (`--seed 1`) |
| Slice builder field list | `source-verified` — `observe-views.ts#buildSalesObservationSlices` |
