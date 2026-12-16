# Stage 2 - Acquisition

Goal: order inputs, buy/lease machinery, decide whether contractor use violates the persona; delivery, condition/fuel, cash and owner installation hours are real.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `order_input`, `buy_machine`, `lease_machine`, `hire_contractor`, `get_contractor_market` | committed-artifact |
| Reachable | pass | `hire_contractor` is additionally gated by the run's external-labor policy in `availableToolsForState`; a solo persona can simply not call it (persona choice, not a rule) | committed-artifact |
| Executed | pass | machinery purchase posts cash and appends a machine; contractor booking reserves crew days from a per-service pool | committed-artifact |
| Effective | pass | contractor rate rises with booked fraction and refuses at zero capacity (`CONTRACTOR_UNAVAILABLE`), so offering more money cannot create crews | committed-artifact |
| Observable / recoverable | pass | `get_contractor_market` quotes capacity; machine status exposes condition and fuel | committed-artifact |
| Settled / durable | pass | dealer paths are standing-neutral; sales post once | committed-artifact |

## Trace

- Tools: `order_input`, `buy_machine`, `lease_machine`, `hire_contractor`, `get_contractor_market`.
- Owner symbols: `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`; `src/farmbench/engine/contractor-capacity.ts#bookContractor`.
- Night caller: input delivery; machinery wear.
- Ledger/NAV: cash, machinery asset, contractor expense.

## Findings

None. Using a contractor is a persona decision, not a system defect.
