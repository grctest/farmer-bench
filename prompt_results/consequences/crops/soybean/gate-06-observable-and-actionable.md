# Gate 6 — Observable and actionable (`soybean`)

Gate verdict: **Partial (not exhaustively traced)**

| Trace | Value |
|---|---|
| Public tool/action and schema | `get_field_status`, pollination/weather/grain alerts |
| Registration / availability | Status tools read persisted state |
| Handler | `buildObservation`; `observe-alerts.ts` |
| Engine mutation | Read-only |
| Scheduler/Night caller | Night alerts |
| Persisted state / invariants | Reads stand, hives, lots |
| Observation / alert | Pollination and wet-bin alerts; `enablingTool` on rejections |
| Recovery action | Advertised tools |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | n/a |
| Source symbol | `observe.ts#buildObservation` |
| Evidence class | source-verified existence; partial coverage |

## Assessment

Alerts and rejection codes exist and are specific. Full proof that each fires before irreversible
loss for soybean was not established in this read-only audit.
