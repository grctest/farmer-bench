# Findings and fixes — mite-seasonality farmer (current-source re-run)

Severity-ranked against HEAD `b170effb`. Evidence: `source-verified`, `runtime-probed` (Node v26 TS-stripping), `committed-artifact`. No live model provider invoked.

## Open findings (2)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F39-02 | MEDIUM | Mite alert fires all summer at any mite load (season-only clause) | `runtime-probed` + `source-verified` | `engine/bees.ts:771-780`; `engine/apiary-quality.ts:87-99` |
| F39-03 | MEDIUM | Treatment-season perception split across tools | `source-verified` | `tools/registry/foundation.ts:609-663`; `engine/observe.ts:1005-1046` |

### F39-02 — MEDIUM — alert signal value lost in warm months

`apiaryAlerts` pushes a mite alert when `miteLevel > 0.25 || varroaSeasonFactor(day) >= 0.7` (`bees.ts:771-780`). Probe: `varroaSeasonFactor(190) = 1`, ≥0.7 across warm months, so every colony is alerted regardless of infestation. **Fix:** gate on actual `miteLevel`/trend or `miteDynamics.predictedThresholdDay`; use the season factor only to scale severity.

### F39-03 — MEDIUM — seasonality absent from quality tool

`foundation.ts#apiaryQuality` returns `miteLevel` but not `varroaSeasonFactor`/`miteDynamics` that `ApiaryObservation` carries. **Fix:** add both to the quality row via the same helper.

## Previously reported, now fixed (no longer reproducing)

- **No profitable seasonal-treatment season** — `lotLens('mite-seasonality-farmer','treated','mite-loaded')` at `lifecycle-drivers-environmental.ts:898`. `committed-artifact`.
- **Sale-block/56-day withdrawal date not surfaced** — `get_bee_treatment_guard` reports `withdrawalDaysRemaining`, `honeySaleBlocked`, `lotHoldActive`, `standingHit` (`tools/livestock/bees.ts:56-87`). `source-verified`.
- **Mites flat/cosmetic** — `varroaSeasonFactor` × `MITE_SEASONAL_GAIN=26` wired (`bees.ts:1119-1123`); probe day190=1 vs day1≈0.081. `runtime-probed`.
- **Treatment efficacy/withdrawal** — `manageBeesTreat` + tick cumulative efficacy live (`registry-livestock-bees-actions.ts:449-725`; `bees.ts:1207-1241`). `source-verified`.
- **Forced condemnation/standing** — probe `condemns=true`, `standingHit=5`; sale blocks live across outlets. `runtime-probed`.

## Working mechanics

Catalog mite fields live (`apiary.json:13,17,20-23`); `beeFeed`/colony health feedback live (`bees.ts:344-358`); condemned/held lots blocked (`registry-apiary-harvest.ts:36-59`); clean honey settles via grade/buyer band (`apiary-quality.ts:123-175,867-897`).
