# Stage 7 — Profit

## Stage verdict: Not verifiable

Purchases settle real cash/lots, but no purchase-timing counterfactual exists and the structural divergence mechanisms (shocks in standard, carrying cost) are absent; a source-only audit cannot claim bulk buying pays.

## Scope

Compare bulk, just-in-time, shocked and overbought strategies through input consumption, work completion, crop sale gates, cash, inventory and NAV.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `order_input`, `refuel`, `sell_spot`, planting/harvest work orders | source-verified |
| Provider schema/fallback/aliases | graded lot id, quantity aliases normalized | source-verified |
| Dispatcher validation | sale gates and result-code narrowing | source-verified |
| Handler | purchases post prepaid cash; deliveries mint lots; work orders consume inputs | source-verified |
| Engine mutation | `machineFuelBurnL` (machinery.ts:971) burns tank litres; `consumeSeedInventoryForPlantOrder` consumes seed; no inventory carrying pass | source-verified |
| Scheduler/Night caller | `runScheduler` posts fuel/wear; finance Night has no carry cost | source-verified |
| Persisted state/invariants | cash/ledger agreement, safe-integer litres/lots | source-verified |
| Observation | `get_input_market`, `lowFuelReserveObservation`, payable wall | source-verified |
| Ledger/NAV/scoring | `computeDetailedNav`, `FORCED_LIQUIDATION_HAIRCUTS`; committed reference seeds 1/2/3 = −2,095,172 / −3,531,137 / +1,315,119¢ | committed-artifact |

## Positive path

Bulk purchases fill the yard tank and sheds, field work consumes real litres, and harvest lots sell through graded sale paths.

## Negative/guard path

Overbuying leaves inventory exposed only to the terminal liquidation haircut; shocked runs cannot be demonstrated in standard play.

## Findings

- **IB-06 (Low):** no purchase-timing counterfactual or persona profitability floor. Fix: publish a paired bulk-vs-just-in-time lens through `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` on a profitable seed and a reviewed floor; do not invent constants.
- **IB-01/IB-02 (High/High):** the two structural preconditions for timing to matter are absent, as detailed at stages 5 and 6.

Source label: source-verified for mechanics; committed-artifact for baseline. No runtime probe was run.
