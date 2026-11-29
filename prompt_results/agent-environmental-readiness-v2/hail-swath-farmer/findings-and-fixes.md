# Findings and fixes — hail-swath farmer (current re-run)

Re-audit against current `src/`, `lat.md/` and the committed reference artifact. Evidence: **[S] source-verified**, **[R] runtime-probed** (Node 26 type-stripping), **[A] committed-artifact**. No live provider; no source/`lat.md/`/golden/reference changes.

## Verdict

Seven stale findings re-verified: two partial (H-01 arming path now public, H-04 alert added) and five OPEN. Swath geometry is genuinely per-field and the no-floor bug stays fixed; the remaining gaps are reachability on the default seed, a 0.3 background floor, free repositioning, damage-blind response and a proxy profit lens. Critical downgraded to High/partial because arming is now public.

## Summary table

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| H-02 | High | 0.3 background floor on out-of-swath fields | OPEN | [S] |
| H-03 | High | Proxy profit | OPEN | [A][S] |
| H-01 | Critical→High | Hail dormant on audit seed; public arming now exists | PARTIAL | [R][S] |
| H-04 | Medium-High→Medium | No hail outlook; alert added | PARTIAL | [S] |
| H-05 | Medium | Free field repositioning despite "priced" description | OPEN | [S] |
| H-06 | Medium | Response not damage-driven | OPEN | [S] |
| H-07 | Medium | Kill cliff / attribution | OPEN | [S] |

### H-02 — Background floor
`agronomy.ts:1208-1212` applies `min(1, regional × 0.3)` to out-of-swath fields (`HAIL_BACKGROUND_INTENSITY_SHARE`, `:172`). [S]
**Fix:** gate on real severity or zero the share; clean-field band test.

### H-03 — Proxy profit
`cropLens('hail-swath-farmer', …, 160, 50, …)` (`lifecycle-drivers-environmental.ts:766-769`); artifact delta 1,760,000; seeds `profitable:false`. [A][S]
**Fix:** real inside-vs-outside counterfactual and profitable seed.

### H-01 — Partial: dormant seed, arming resolved
[R] 0 hail rolls on seed 1 (catalog p=0.20). RESOLVED [S]: `arm_disaster_campaign(eventId:'hail')` (`tools/registry/events.ts:228-262`) stages the event publicly; `isEventActive('hail')` activates swath math [S]. [R] Swath is per-field when active (day 3 f2 0.46 vs f1/f3 0).
**Fix:** make the audit seed reach hail; assert two centroids with different damage.

### H-04 — Partial perception
OPEN [S]: no `get_hail_outlook`; `FieldObservation` lacks band/width/offset; `get_climate` absent from fallback JSON. IMPROVED [S]: hail-damage alert with `enablingTool: get_field_microclimate` (`observe-alerts.ts:1029-1034`).
**Fix:** add outlook tool with per-field predicted intensity/damage.

### H-05 — Free repositioning
`set_field_microclimate` (`quotes.ts:949-1041`) writes centroid/multiplier with no charge or cooldown, despite its description claiming pricing. [S]
**Fix:** bounded charge and once-per-day limit.

### H-06 — Response not damage-driven
`report_crop_loss` has no hail basis; `cropWeatherStress` `replantRecommended` from population/crusting only (`crop-zones.ts:1468-1477`). [S]
**Fix:** accept `hailDamagePct`; add `hailReplantRecommended` from `deathCause === 'hail'`.

### H-07 — Kill cliff / attribution
`HAIL_KILL_THRESHOLD = 0.6` binary kill (`agronomy.ts:170`); harvest report omits hail breakdown. [S]
**Fix:** graded survival and report factor.

## Previously reported — now resolved (verified)

`hailDamageForField` has no `Math.max(..., regional)` floor (`weather.ts:1332-1341`) [S]; field centroid/multiplier settable [S]; stage-weighted damage settles (`yield.ts:416-435`) [S]; public arming tool [S].

## Confirmed working (not findings)

`hailSwathIntensity` wind-oriented seeded band (`weather.ts:1287-1329`) [S][R]; `hailSwathForDay` per-day geometry (`spatial/weather-field.ts:70-104`) [S]; per-field intensity variation [R]; hail damage alert [S].

## Recommended fix order

H-02 + H-03 → H-01 → H-04 → H-05/H-06/H-07.
