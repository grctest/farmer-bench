# Gate 5 — Persistent (`soybean`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Year boundary, terminate, replant |
| Registration / availability | No annual stand reset at boundary (`crop-completion.ts:1773-1852`) |
| Handler | `advanceFieldCrop` |
| Engine mutation | Stand kept; special cases only perennial/flower (`:1796-1820`) |
| Scheduler/Night caller | Agronomy tick |
| Persisted state / invariants | Stand, soil N, seedbank, lots |
| Observation / alert | No soybean unharvested alert (`observe-alerts.ts:1063-1066`) |
| Recovery action | `terminate_crop` (`crop-completion.ts:1703-1713`) |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | No writedown on terminate |
| Source symbol | `field-history.ts#UNHARVESTED_HISTORY_MARKERS` |
| Evidence class | source-verified |

## Assessment

Soil N, seedbank, pathogen history and lot condition persist. The named unharvested marker does not
exist for soybean, and the planting-row helper is uncalled, so a failed soybean rotation has no
marker penalty.
