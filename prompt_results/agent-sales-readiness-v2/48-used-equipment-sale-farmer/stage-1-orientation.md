# Stage 1 - Orientation

Question: does `buildObservation` surface machine condition, book value and resale estimate before a sale?

## What works

- `buildObservation` publishes an `assetSales.machines` slice with, per machine, `machineId`, `quoteCents` (`realisticResaleValueCents(machine, machine.condition, clock)`), `bookCents` (`machineBookValueCents(machine)`) and `enablingTool: sell_machine` (`src/farmbench/engine/observe-views.ts:1445-1455`; declared in `src/farmbench/engine/observe.ts:2109-2137`).
- `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:650+`) publishes condition, engine hours, out-of-service, maintenance status, hours until service, odometer and lease/fuel state, so condition and hours are visible outside the NAV slice too.
- The auction listing mark is also published from `machineBookValueCents` for auction observation (`lat.md/machinery-labor.md`, acquisition paragraph).

## What is broken or missing

- The observation `bookCents` calls `machineBookValueCents(machine)` with no equipment-ledger balance, while the sale handler calls `machineBookValueCents(machine, accountBalanceCents(state.ledger, 'equipment'))` (`src/farmbench/tools/registry/machinery.ts:1518-1520`). The agent's pre-sale book value can therefore differ from the book value used for the posted gain/loss. See FB-48-03.
- The observation quote is the same as the sale gross, but the net proceeds (after 3% commission and 15,000c transport) are not shown; the auction settlement view is only visible after calling the tool.

## Fix

Pass the equipment ledger balance into the observation book value (or share one `machineSaleBookValueCents(machine, ledger)` helper), and include `netProceedsCents` from `auctionSettlement(quoteCents)` in the asset-sales slice.
