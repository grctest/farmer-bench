# Stage 1 — Orientation

## Stage verdict: Partially functional

`get_input_market` is state-grounded and publishes quotes, stock, ETAs, tiers, in-transit exposure and shock records; low fuel reserve and machinery reads are live, but shock data is empty in standard play.

## Scope

Verify current quotes, macro signals, stock, tank reserves, incoming deliveries and shock warnings before buying.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_input_market` markets `*` (markets.ts:1219), `refuel` machinery `M/A/E` (machinery-logistics.ts:185-188), machinery/fuel observation tools | source-verified |
| Provider schema/fallback/aliases | `get_input_market` ignores caller args; `refuel` admits `machineId`/`machine_id`, `litres`, `source`, `grade` | source-verified |
| Dispatcher validation | `validateToolArgs`, `normalizeToolArgKeys`, phase locks | source-verified |
| Handler | `get_input_market` derives quotes from `inputMarketQuote` and `activeShocks` (markets.ts:1225-1265); `refuel` uses one `dieselQuoteCentsPerL` (machinery-logistics.ts:217-225) | source-verified |
| Engine mutation | none for reads | source-verified |
| Scheduler/Night caller | `activeShocks` empty in standard (systems.ts:81-94) | source-verified |
| Persisted state/invariants | `state.machinery.machines[].fuelTankL`, yard diesel seam, scheduled fuel deliveries, `state.supplyShocks` | source-verified |
| Observation | `lowFuelReserveObservation` (machinery.ts:889-897), `get_input_market` extras | source-verified |
| Ledger/NAV/scoring | prepaid cash and delivered lots | source-verified |

## Positive path

An agent reads per-product quotes with supplier tiers and macro move, yard-tank stock and low-reserve alerts, pending deliveries and any active shock warnings before deciding to buy.

## Negative/guard path

Unknown products yield catalog fallback quotes; a low tank publishes `FUEL_RESERVE_LOW` with usable litres.

## Findings

- **IB-01 (Medium here, High at stage 5):** no shock warnings appear in standard runs because the shock system is not created. Fix at `src/farmbench/engine/systems.ts#catalogSystemOptions`.

Source label: source-verified throughout. No runtime probe was run.
