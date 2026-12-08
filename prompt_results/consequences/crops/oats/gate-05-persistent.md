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

Stand, seedbank and lot condition survive the boundary. The named unharvested marker and its fitness haircut are not wired for oats - the marker map covers only pumpkin and dry bean (`field-history.ts:694-698`), and even those cannot be produced today because the yield-less planting-row helper `withPlantingHistoryQuality` has no caller (`field-history.ts:669-685`; harvest rows always carry a yield, `crop-completion-harvest.ts:150-170`).
