# Gate 6 — Observable and actionable (`corn`)

Gate verdict: **Partial (not exhaustively traced)**

| Trace | Value |
|---|---|
| Public tool/action and schema | `get_field_status`, grain/storage status, weather/spray alerts |
| Registration / availability | Field status tools read persisted stand |
| Handler | `buildObservation` (`observe.ts`) and `observe-alerts.ts` |
| Engine mutation | Read-only |
| Scheduler/Night caller | Night alert generation |
| Persisted state / invariants | Reads `cropStand`, lots, `infectionPressure` |
| Observation / alert | Frost/crust/wet-bin/rotation alerts; `enablingTool` on rejection codes |
| Recovery action | Advertised enabling tools (e.g. `get_replant_advice`, `sell_grain`) |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | n/a |
| Source symbol | `observe.ts#buildObservation`; `observe-alerts.ts` |
| Evidence class | source-verified (existence), partial (coverage) |

## Assessment

Rejection codes and alerts are specific and non-destructive (e.g. `FIELD_OCCUPIED`,
`FROST_RISK`, `CROP_NOT_MATURE`, `OUTSIDE_HARVEST_WINDOW`). I did not prove every alert fires before
irreversible loss for corn; this gate is therefore partial rather than passed.
