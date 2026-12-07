# Gate 5 — Persistent (`corn`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Year boundary (`end_day` across 365), replant/terminate |
| Registration / availability | Stand persists with no year-boundary clear for annual corn (`crop-completion.ts:1773-1852`) |
| Handler | `advanceFieldCrop` |
| Engine mutation | `cropStand` kept; only perennial life expiry (`:1796-1804`) and flower cut cycle (`:1805-1820`) are special-cased |
| Scheduler/Night caller | Agronomy tick across year boundary |
| Persisted state / invariants | `cropStand`, `compaction`, `weedSeedbank`, `fieldHistory`, lots |
| Observation / alert | Unharvested alert only for pumpkin/dry_bean (`observe-alerts.ts:1063-1066`) |
| Recovery action | `terminate_crop` clears the stand (`crop-completion.ts:1703-1713`) |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | Stand value via NAV; terminated stand leaves no writedown |
| Source symbol | `crop-completion.ts#advanceFieldCrop`; `field-history.ts#UNHARVESTED_HISTORY_MARKERS` |
| Evidence class | source-verified |

## Assessment

Stand, compaction, seedbank and lot state survive the boundary (good). But the documented
"unharvested marker" persistence path is not implemented for corn: `UNHARVESTED_HISTORY_MARKERS`
contains only `pumpkin` and `dry_bean` (`field-history.ts:694-698`), and the helper that would seed a
yield-less planting row, `withPlantingHistoryQuality` (`field-history.ts:669-685`), has no caller.
