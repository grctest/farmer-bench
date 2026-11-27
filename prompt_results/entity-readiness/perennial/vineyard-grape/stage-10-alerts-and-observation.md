# Stage 10 — Alerts and observation (`grape`)

**Verdict: Partially functional.** Care alerts are actionable; compact observation lacks age/load.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `perennial:prune:<field>` / `perennial:thin:<field>` alerts | S | `perennial-blocks.ts#perennialBlockAlerts:711–740` | pass |
| Severity high/medium when `late > 30` | S | `perennial-blocks.ts:719`, `:734` | pass |
| Enabling tools registered | S | `registry/perennial-blocks.ts:102`, `:131`, `:723`, `:738` | pass |
| Alerts reach `buildObservation` | S | `observe-views.ts:2794`; `observe.ts#buildObservation:2170` | pass |
| Payback warning for a three-year block | S | `observe-alerts.ts#perennialPaybackAlerts:824–851`; `observe-views.ts:2795` | pass |
| Windows disclosed on care results | S | `registry/perennial-blocks.ts#careWindowData:29–53` | pass |
| `FieldObservation` carries age/load | S | `observe.ts#FieldObservation:674–740` has no perennial key; age/load only in `registry/perennial-blocks.ts:349–363` | fail P-08 |

## Trace

`perennialBlockAlerts` (pure over state) → `buildObservationTail`'s `allAlerts` (`observe-views.ts:2785–2805`) → provider prompt (`providers/prompt.ts#buildDayPrompt`) → enabling tools resolve to registered names → no ledger/NAV effect → invariants unchanged. Recovery path is explicit: call the named tool in `nextOpenDay`; a late prune points to the next year. `perennialPaybackAlerts` has no enabling tool (minor).
