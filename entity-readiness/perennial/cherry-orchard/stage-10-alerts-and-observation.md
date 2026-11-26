# Stage 10 — Alerts and observation (`cherry`)

**Verdict: Partially functional.** Care alerts actionable; age/load absent from compact observation.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Prune/thin alerts with field-scoped ids | S | `perennial-blocks.ts#perennialBlockAlerts:711–740` | pass |
| `late > 30` severity (prune high, thin medium) | S | `perennial-blocks.ts:719`, `:734` | pass |
| Enabling tools registered | S | `registry/perennial-blocks.ts:102`, `:131`, `:723`, `:738` | pass |
| Alerts reach `buildObservation` | S | `observe-views.ts:2794`; `observe.ts#buildObservation:2170` | pass |
| Payback warning for a five-year block | S | `observe-alerts.ts#perennialPaybackAlerts:824–851`; `observe-views.ts:2795` | pass |
| Care windows on tool results | S | `registry/perennial-blocks.ts#careWindowData:29–53` | pass |
| `FieldObservation` carries age/load | S | `observe.ts#FieldObservation:674–740`; age/load only at `registry/perennial-blocks.ts:349–363` | fail P-08 |

## Trace

`perennialBlockAlerts` → `buildObservationTail` `allAlerts` (`observe-views.ts:2785–2805`) → provider prompt → registered enabling tools → no ledger/NAV → invariants unchanged. Recovery explicit via `nextOpenDay`; `perennialPaybackAlerts` lacks an enabling tool (minor).
