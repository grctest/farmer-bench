# Stage 2: Acquisition

Ordering inputs, buying/leasing machinery, and deciding whether contractor services violate the no-hire persona.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified (doc) | `order_input`, `buy_machine`, `lease_machine`, `hire_contractor`, `get_contractor_market`. |
| Reachable | Partial | Cash/loans and lead times; not re-traced. |
| Executed | Partial | Purchase/lease handlers exist; not re-probed. |
| Effective | Partial | Machinery slots come from the delivered, serviceable fleet (`capacity.ts:355-377`). |
| Observable | Verified | Machine condition/fuel and cash reads. |
| Settled | Partial | Cash/loan postings; machinery asset value in NAV. |
| Repeatable | Partial | Cap- and cash-bound. |

## Trace

- Public tool/action: as listed.
- Registration/availability: machinery/labour groups.
- Handler: machinery purchase/lease and contractor tools.
- Engine mutation: fleet, cash/loans.
- Scheduler/Night caller: wear/fuel in the Night machinery pass.
- Persisted state/invariants: `MachineState`, finance.
- Observation/alert: condition and fuel notices.
- Ledger/NAV: cash/loan; machine book value.
- Source symbol: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`.
- Evidence class: source-verified (capacity derivation) + committed-artifact.

## Verdict

Partially functional. For this persona, `hire_contractor` is a deliberate boundary: it is exposed but out of persona scope. A zero-machine farm still receives `base.machines = 1` (SOLO-B), which is relevant when deciding whether acquisition is truly required.
