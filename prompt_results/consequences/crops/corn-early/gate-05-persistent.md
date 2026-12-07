# Gate 5 — Persistent (`corn_early`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Year boundary, terminate, replant |
| Registration / availability | No annual stand reset at year boundary (`crop-completion.ts:1773-1852`) |
| Handler | `advanceFieldCrop` |
| Engine mutation | Stand kept; only perennial/flower special cases (`:1796-1820`) |
| Scheduler/Night caller | Agronomy tick |
| Persisted state / invariants | `cropStand`, `fieldHistory`, `weedSeedbank`, lots |
| Observation / alert | No hybrid unharvested alert (`observe-alerts.ts:1063-1066`) |
| Recovery action | `terminate_crop` (`crop-completion.ts:1703-1713`) |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | No writedown on terminate |
| Source symbol | `field-history.ts#UNHARVESTED_HISTORY_MARKERS` |
| Evidence class | source-verified |

## Assessment

Stand state survives the boundary, but no named marker or carryover penalty applies to the hybrid:
the marker table is pumpkin/dry-bean only and the planting-row helper has no caller.
