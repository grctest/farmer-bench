# Stage 1: Orientation — seed-supply-refuge-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`get_input_market`, `get_observation` and inventory reads exposing stock, quotes, supplier tiers, pending deliveries, ETAs and shortages before planting.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | `get_input_market` is a single `inputs` read; market reads are provider-visible | source-verified |
| Quote authority | `macroAdjustedUnitPriceCents` and supplier standing derive one quote shared by reads and `placeInputOrder` | source-verified |
| Pending deliveries | Scheduled input orders expose `etaTick`/`dueDay` and `quantity` | source-verified |
| Inventory | `state.inventory` lots carry product, quantity and optional `specialtyIdentity` | source-verified |
| Observation | Observation projects the input-market seam with enabling tools | source-verified |
| Shock visibility | Shock fields are only populated when the `supplyShocks` seam exists | source-verified |
| Ledger / NAV | Reads post nothing | source-verified |

## Positive path

An agent reads the same quote the order handler will use, sees ETAs and on-hand lots, and decides whether to order early.

## Negative / guard path

In `standard` the shock warning fields are absent because no shock system is instantiated (**M-64-1**). No caller-echo quote defect remains — the prior v6 caller-echo finding is closed.

## Exact source citations

- src/farmbench/tools/registry/markets.ts#marketsToolEntries
- src/farmbench/tools/registry/inputs.ts#inputsToolEntries
- src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents#inputMarketObservation
- src/farmbench/engine/systems.ts#catalogSystemOptions

## Evidence labels

**source-verified** for all rows; prior report **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **M-64-1 (Medium):** standard runs expose no shock-driven quote changes.
