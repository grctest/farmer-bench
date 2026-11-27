# Stage 1: Orientation — input-bulk-buyer-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`get_input_market`, `get_observation` and machinery/fuel reads exposing quotes, macro signals, stock, tank reserves, incoming deliveries and shock warnings before buying.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | `get_input_market`, `get_observation` and machinery/fuel status reads are single provider-visible entries | source-verified |
| Quote projection | Observation reads the same `macroAdjustedUnitPriceCents` authority used by orders and diesel quotes | source-verified |
| Stock / tank | `INPUT_STOCK_CAPS`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L` and low-reserve observations are published | source-verified |
| Incoming | Scheduled deliveries expose due day/ETA and quantity | source-verified |
| Advice | `adviceObservation` publishes signals but is advisory | source-verified |
| Shock warnings | Populated only when the `supplyShocks` seam exists | source-verified |
| Ledger / NAV | Reads post nothing | source-verified |

## Positive path

An agent sees the quote, macro signal, tank reserve and delivery ETA from one observation before deciding to buy.

## Negative / guard path

In `standard`, shock warnings are absent because the shock system is never created (**IB-01**). No caller-echo quote defect remains.

## Exact source citations

- src/farmbench/tools/registry/markets.ts#marketsToolEntries
- src/farmbench/tools/registry/inputs.ts#inputsToolEntries
- src/farmbench/engine/observe.ts#buildObservation
- src/farmbench/engine/machinery.ts#lowFuelReserveObservation#YARD_TANK_CAPACITY_L#FUEL_TANK_RESERVE_L
- src/farmbench/engine/info-network.ts#adviceObservation

## Evidence labels

**source-verified** for all rows; prior report **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **IB-01 (High):** standard runs expose no shock signal.
