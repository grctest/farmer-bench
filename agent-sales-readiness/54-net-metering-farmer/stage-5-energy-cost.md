# Stage 5 — Energy cost

This is the one fully working half of the net-metering ledger. `irrigationEnergyCostCents` computes a real cash cost from pumped volume, and its single production caller `applyIrrigateCompletion` posts a balanced ledger entry and debits `finance.cashCents`. The agent pays for power when it irrigates. [[lat.md/land-water#Water rights]]

## What works

- `irrigationEnergyKwh` (`src/farmbench/engine/water-rights.ts:401-413`) converts applied mm × acres to kWh using well efficiency and `DEFAULT_ENERGY_KWH_PER_ML = 1.8` (`:54`); `irrigationEnergyCostCents` (`:416-432`) multiplies by the price (12/11/10 c/kWh from source type at `:956-961`) and validates the result is a non-negative safe integer.
- `applyIrrigateCompletion` (`:850-1066`) is the sole production caller (`:952`) and reaches cash: it posts a `utilities` debit / `cash` credit ledger entry (`:1050-1058`) and subtracts `costCents` from `finance.cashCents` (`:1062-1065`), recording an `IrrigationEventState` with `energyKwh`/`costCents` (`:968-976,977-985`).
- Reachability is real: `crop-completion.ts` imports `applyIrrigateCompletion` at `:86` and dispatches to it at `:1338` from work-order settlement; the `irrigate_field` work order is created in `registry-work-orders.ts:1201` and the tool description states "pumping posts an electricity expense" (`field-work.ts:203`). [[lat.md/tool-domains#Work-order tools]]

## What is broken or missing for an AI agent

- The cost is **visible only as a generic utilities ledger line and a reduced cash balance**; there is no per-action price/quantity surfaced back to the agent in the work-order result beyond the event record, so an agent cannot easily optimise energy spend from tool feedback.
- The price is a hardcoded literal rather than catalog-driven (F-02), so the documented catalog `base_price` is not the observable source of truth.
- There is no offsetting credit: every kWh pumped is a pure debit, even if the farm could hypothetically generate/export (F-01).

## How to fix

- Include `costCents`, `energyKwh`, and effective `centsPerKwh` in the `irrigate_field` completion result data so an agent can see and plan the energy cost.
- Source the price from the catalog/calibration registry (F-02) and echo it in the result.
- If a net-metering credit is introduced (F-01), net the credit against this debit in the same ledger path and expose both legs.

## Evidence

Source-verified chain: `water-rights.ts:54,416-432,850-1066(952-962,968-985,1050-1065)` ← `crop-completion.ts:86,1338` ← `registry-work-orders.ts:1201`, `field-work.ts:203`. Grep confirms one production caller of `irrigationEnergyCostCents`. Seed-1 probe settled a real year (see README); no live model provider used. See [[lat.md/land-water#Water rights]].
