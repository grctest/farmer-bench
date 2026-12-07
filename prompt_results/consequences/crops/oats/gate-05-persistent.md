# Gate 5 — Persistent (`oats`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Year boundary, terminate, replant |
| Registration / availability | No annual stand reset (`crop-completion.ts:1773-1852`) |
| Handler | `advanceFieldCrop` |
| Engine mutation | Stand kept; only perennial/flower special cases (`:1796-1820`) |
| Scheduler/Night caller | Agronomy tick |
| Persisted state / invariants | Stand, seedbank, lots |
| Observation / alert | No oats unharvested alert (`observe-alerts.ts:1063-1066`) |
| Recovery action | `terminate_crop` (`crop-completion.ts:1703-1713`) |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | No writedown on terminate |
| Source symbol | `field-history.ts#UNHARVESTED_HISTORY_MARKERS` |
| Evidence class | source-verified |

## Assessment

Stand, seedbank and lot condition survive the boundary. The named unharvested marker and its fitness haircut are not wired for oats (or any crop except pumpkin/dry bean), and the planting-row helper has no caller.
