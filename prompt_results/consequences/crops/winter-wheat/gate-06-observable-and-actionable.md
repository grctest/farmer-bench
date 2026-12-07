# Gate 6 — Observable and actionable (`winter_wheat`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | `get_field_status`, vernalization/winterkill/Fusarium/sprout/grain alerts |
| Registration / availability | Status tools read persisted state |
| Handler | `buildObservation`; `observe-alerts.ts` |
| Engine mutation | Read-only |
| Scheduler/Night caller | Night alerts |
| Persisted state / invariants | Reads chill hours, stage, lots |
| Observation / alert | Vernalization progress published (`phenology.ts:994-1008` docs); un-met chill diagnosable |
| Recovery action | Enabling tools on rejections |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | n/a |
| Source symbol | `observe.ts#buildObservation` |
| Evidence class | source-verified existence; partial coverage |

## Assessment

A warm autumn is diagnosable from published vernalization progress rather than an unexplained stalled stand. I did not prove the full set of winterkill/Fusarium/sprout alerts fires early enough, so this gate is partial.
