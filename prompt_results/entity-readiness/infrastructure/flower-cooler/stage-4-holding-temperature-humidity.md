# Stage 4 — Holding temperature and relative humidity


**Verdict: Partial (source-verified).** Setpoints are persisted per lot from the catalog, not on a cooler asset the agent can see and correct.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Setpoints are catalog-derived 2-5 C / high RH | source-verified | storage.ts:1027-1083 (`grainHandling` ornamental profile, defaults 4 C / 92% RH) |
| Caller temperature/RH/grade/price are ignored | source-verified | storage.ts:1084-1091 (`ignoredArgs`) |
| Setpoints stored on the lot | source-verified | storage.ts:1092-1113 (`storageQuality.holdingTempC/holdingRhPct`) |
| No cooler-level setpoint view/correction | source-verified | no such tool in registry |

## Trace

`holdFlowers` reads `context.catalog.grainHandling.profiles` for a `handling_class:'ornamental'` match and stores the midpoint of the safe temperature/RH band on the lot (:1069-1083). The caller cannot forge the setpoint (:1084-1091). This is a real, persisted holding condition and it drives nightly decay (stage 5), but it lives on the lot rather than on a cooler asset, so there is no agent-visible cooler hold to set or correct and no grain-moisture logic is misapplied (**F-C5**).
