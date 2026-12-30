# Stage 5 — Energy cost

## Question

Does `irrigationEnergyCostCents` debit cash as a real cost?

## Source trace

- `irrigationEnergyCostCents` (`src/farmbench/engine/water-rights.ts:892`)
  computes `irrigationEnergyKwh(mm, acres, well) × electricityCentsPerKwh`
  (default `DEFAULT_ELECTRICITY_CENTS_PER_KWH = 12`, overridden by the right's
  catalog `energyCostCentsPerKwh`).
- `completeIrrigationOrder` prices each pass at
  `water-rights.ts:1919-1930` and posts a balanced entry:
  `utilities` debit / `cash` credit at `water-rights.ts:2070-2087`.
  It also records `energyKwh` and `costCents` on the `IrrigationEventState`
  (`water-rights.ts:1945-1956`) and writes a
  `IRRIGATION_OVERAPPLICATION` notice that explicitly states the pumped volume
  is charged to electricity.
- Pre-irrigation quote: `get_water_status` (`water.ts:118`) reads
  `plannedMm`/`plannedAcres` and computes `projectedEnergyCostCents`
  (`water.ts:268-279`).

## Probe (`--seed 1`)

- `get_water_status` with no args → `code: OK`,
  `fields[0].projectedEnergyCostCents: undefined` (no planned depth supplied).
- `get_water_status {plannedMm: 25}` → `code: VALIDATION_ERROR`,
  `issues: [{ path: '', message: 'must NOT have additional properties' }]`.
- The engine-level irrigation debit is covered by the source call chain above;
  `irrigationEnergyCostCents` has a live caller at `water-rights.ts:1927` and
  the ledger posting at `water-rights.ts:2070`.

## What works

- Pumping energy is a real cash cost, posted to `utilities` against `cash`,
  and the per-event `energyKwh`/`costCents` are persisted for later status
  reads and audits.
- The effective tariff is per water right, so a purchased right carries the
  catalog source's `energy_cost_cents_per_kwh`.

## What is broken or missing for an agent

- **The pre-irrigation energy quote is unreachable through the tool surface.**
  `get_water_status` reads `plannedMm` and `plannedAcres` from its arguments
  (`water.ts:128-129`), but the tool entry at `water.ts:118-124` has no
  `inputSchema`. The registry falls back to
  `{ type: 'object', additionalProperties: false }`
  (`src/farmbench/tools/registry.ts:1168-1171`), so the dispatcher rejects
  `plannedMm` with `VALIDATION_ERROR`. As a result the only advertised way to
  price the electricity cost before booking irrigation is dead, and the tool
  description does not mention the inputs either.
- The power-status `buyCentsPerKwh` (8) is not the irrigation tariff (12 by
  default), so an agent estimating energy cost from `get_power_status` will be
  off by ~4 c/kWh.

## Fix

- Add an `inputSchema` to the `get_water_status` tool entry in
  `src/farmbench/tools/registry/water.ts` declaring `plannedMm` and
  `plannedAcres` (number, minimum 0), and mention them in the description.
- Publish the effective pumping tariff in `get_water_status` per field
  (`energyCostCentsPerKwh`) so the agent sees the tariff that will actually be
  charged.

## Evidence class

`runtime-probed` (`waterStatusNoArgs`, `waterStatusWithPlannedMm`) plus
`source-verified` (`water-rights.ts:892,1927,2070`, `water.ts:118,270`).
