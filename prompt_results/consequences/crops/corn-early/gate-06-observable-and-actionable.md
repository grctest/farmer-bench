# Gate 6 — Observable and actionable (`corn_early`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `get_field_status`, replant advice, grain status |
| Registration / availability | Status tools read persisted stand |
| Handler | `buildObservation`; `observe-alerts.ts` |
| Engine mutation | Read-only |
| Scheduler/Night caller | Night alerts |
| Persisted state / invariants | Reads stand/lots |
| Observation / alert | Frost/heat/wet-bin; **no thin-stand replant alert** |
| Recovery action | Advertised enabling tools |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | n/a |
| Source symbol | `crop-zones.ts:1603-1612` |
| Evidence class | source-verified |

## Assessment

Because `REPLANT_TRIGGERS.corn_early` is absent, `hasReplantTriggerForCrop` is false and the hybrid
never raises a population-based replant recommendation, even though full-season corn does. Other
alerts were not exhaustively traced.
