# Gate 5 — Persistent (`winter_wheat`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Day-365 boundary, terminate, replant |
| Registration / availability | No annual stand reset (`crop-completion.ts:1773-1852`) |
| Handler | `advanceFieldCrop` |
| Engine mutation | Stand, stage and `vernalizationHours` carried; only perennial/flower special cases (`:1796-1820`) |
| Scheduler/Night caller | Agronomy tick |
| Persisted state / invariants | Stand + chill hours + lots survive |
| Observation / alert | No wheat unharvested alert (`observe-alerts.ts:1063-1066`) |
| Recovery action | `terminate_crop` (`crop-completion.ts:1703-1713`) |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | No writedown on terminate |
| Source symbol | `crop-completion.ts#advanceFieldCrop` |
| Evidence class | source-verified |

## Assessment

The central persistence claim holds: stand stage and chill hours are not silently reset at Day 365. However the persisted stand is not given a horizon marker or carryover penalty, and once the single year-1 harvest window is missed it can only be terminated (free) or left as a permanent occupant. [Enhanced: that permanent lock is the whole-field path; on the default zoned path the window is not checked, so the stand stays harvestable but the year-offset bound is unenforced.]
