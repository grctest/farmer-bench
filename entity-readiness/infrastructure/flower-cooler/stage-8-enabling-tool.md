# Stage 8 — The cooler as an enabling tool

Verdict: **Not functional**. The registry and observation builder are live, but neither can disclose a cooler, its load/setpoints or an enabling-tool gate, and no downstream grade/sale action requires a working cooler.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No cooler tool entry |
| Reachable | Fail | No enabling-tool predicate |
| Executed | Fail | No sale/grade handler checks a cooler |
| Effective | Fail | Warm, over-capacity or failed bunches can have no checked consequence |
| Observable and recoverable | Fail | No cooler prerequisite in observation |
| Settled and durable | Fail | No gated settlement |
| Repeatable and economical | Fail | No gate to retry against |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Availability predicate is live | `src/farmbench/tools/registry.ts#availableToolsForState:714` | Filters by phase/state; no cooler gate | source-verified |
| Observation is live | `src/farmbench/engine/observe.ts#buildObservation:2280` | Publishes work orders, storage, alerts; no cooler block | source-verified |
| Enabling-tool integrity is live | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | Validates references for known codes; no flower code | source-verified |
| Design intent requires the gate | `lat.md/tool-catalog.md:29`, `lat.md/navigation.md:17` | Storage/discovery documented; no cooler gate | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No `cool_bunches` or flower-grade sale tool exists.
2. **Registration / availability.** `availableToolsForState:714` has no cooler prerequisite.
3. **Handler.** No downstream sale handler calls a cooler gate.
4. **Engine mutation.** No cooler state changes.
5. **Scheduler / Night caller.** Night pass cannot advance a cooler.
6. **Persisted state + invariants.** No cooler seam.
7. **Observation / alert.** `buildObservation:2280` cannot name the next enabling tool.
8. **Ledger / NAV settlement.** No gated cash movement.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCOOL-04 (High). Fix: add a `flower_cooler` availability predicate in `availableToolsForState:714` and a load/setpoint/next-tool block in `buildObservation:2280`; make florist sale/grade handlers refuse warm, over-capacity or failed stores with specific codes. See `findings-and-fixes.md`.
