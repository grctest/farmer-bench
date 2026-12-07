# Gate 6 — Observable and actionable (`oats`)

Gate verdict: **Partial (not exhaustively traced)**

| Trace | Value |
|---|---|
| Public tool/action and schema | `get_field_status`, frost/boot/drought/wet-harvest/mould alerts |
| Registration / availability | Status tools read persisted state |
| Handler | `buildObservation`; `observe-alerts.ts` |
| Engine mutation | Read-only |
| Scheduler/Night caller | Night alerts |
| Persisted state / invariants | Reads stand, lots |
| Observation / alert | Rejection codes specific (`COLD_SEEDBED_ZERO_YIELD`, `FROST_RISK`, `CROP_NOT_MATURE`) |
| Recovery action | Advertised enabling tools |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | n/a |
| Source symbol | `observe.ts#buildObservation` |
| Evidence class | source-verified existence; partial coverage |

## Assessment

Alerts and rejection codes exist and are non-destructive. Full proof that each oats alert fires before irreversible loss was not established.
