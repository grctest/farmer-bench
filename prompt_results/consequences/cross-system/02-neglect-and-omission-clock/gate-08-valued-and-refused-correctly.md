# Gate 8 — Valued and refused correctly

**Verdict: Fully functional (source-verified).**

Degraded milk, carcass, grain or machine value is consumed identically at spot, elevator, direct,
processing and donation outlets.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `sell_product`, donation/feed/collateral outlets |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | none (read-only gate) |
| Scheduler / Night caller | n/a |
| Persisted state | `HerdState.scc`/`antibioticScreenPositive`/`tankTempC`, lot grade/hold, machine condition |
| Observation / alert | `namedDeadlines` |
| Recovery action | treat / service / dry |
| Buyer / disposal gate | `dairy-operations.ts#milkOutletBlock` (all six alternate outlets), `livestockSaleGate` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/dairy-operations.ts#MILK_ALTERNATE_OUTLETS` |
| Evidence class | source-verified |

## Notes
`MILK_ALTERNATE_OUTLETS` (`dairy-operations.ts:705-712`) enumerates donation, feed diversion, custom
slaughter, insurance, salvage and collateral; `milkOutletBlock` derives grade, SCC discount and
dump share once and applies them to every outlet, ignoring caller override keys
(`MILK_OUTLET_OVERRIDE_KEYS`, `:720-729`). A degraded machine reaches settlement through
`machineWorkRateFactor` in milk yield (`livestock-tick-helpers.ts:536-538`).
