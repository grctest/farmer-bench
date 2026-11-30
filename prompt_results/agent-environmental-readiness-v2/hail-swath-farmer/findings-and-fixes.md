# Findings and fixes — hail-swath farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: wind-driven per-field hail swaths only.

## Current findings

### F1 — High [S] A 0.3 background intensity floor mutes clean fields
`agronomy.ts:1208-1212` applies `min(1, regional × HAIL_BACKGROUND_INTENSITY_SHARE = 0.3)` (`agronomy.ts:227`) to fields the swath misses entirely, so an "unhit" field is never clean and the inside-vs-outside NAV spread is compressed. **Fix:** gate the background branch on real event severity or zero the share; add a clean-field band test. **Positive regression:** with an armed hail day, an out-of-swath field has `hailDamagePct = 0`. **Negative regression:** a field inside the swath still receives the full swath-scaled damage.

### F2 — High [S][A] Profit lens injects yield rather than pricing swath placement
`lensCounterfactuals['hail-swath-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:766-769`) is `cropLens(..., 160, 50, ['unhailed','hailed'])`, pricing an injected 160 vs 50 bu/ac; the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. **Fix:** real inside-vs-outside swath driver using `arm_disaster_campaign(eventId:'hail')`, with a published NAV band and profitable seed. **Positive regression:** outside-swath arm NAV > inside-swath arm NAV at identical soil/planting. **Negative regression:** two arms with identical exposure return equal NAV.

### F3 — Medium [S] Microclimate repositioning is free despite a "priced" description
`set_field_microclimate` (`tools/registry/quotes.ts:949-1041`) writes the bounded centroid/multiplier profile with no charge or cooldown, though its description claims it is bounded and priced. An agent can reposition fields at will, trivializing exposure diversification. **Fix:** add a bounded charge and once-per-day cooldown, returning a clear code when exhausted. **Positive regression:** a second reposition in one day is rejected with a capacity/charge code. **Negative regression:** a single reposition still updates the profile.

### F4 — Medium [S] Response is not hail-damage-driven
`report_crop_loss` has no hail-specific basis, and `cropWeatherStress` (`crop-zones.ts:1468-1477`) derives `replantRecommended` from emerged population/crusting only, not hail severity; no `get_hail_outlook` tool publishes predicted band/width/offset. **Fix:** accept `hailDamagePct` as a claim basis, add `hailReplantRecommended` from `deathCause === 'hail'`, and add an outlook tool with `enablingTool: 'get_field_microclimate'`. **Positive regression:** a hard-hit stand returns `hailReplantRecommended = true`. **Negative regression:** an undamaged stand returns false.

### F5 — Low [S] Hail kill is a binary cliff with no harvest attribution
`HAIL_KILL_THRESHOLD = 0.6` (`agronomy.ts:227`) kills a stand binary-style, and the harvest report (`crop-completion.ts`) omits a hail factor or `deathCause` breakdown. **Fix:** publish graded survival around the threshold and emit hail factor/death cause in the harvest report. **Positive regression:** intensity 0.59 vs 0.61 shows graded, ordered survival. **Negative regression:** no-hail fields show factor 1 and no death cause.

## Resolved since the prior audit

- **Former H-01 — no public hail arming:** RESOLVED. `arm_disaster_campaign` with `eventId:'hail'` (`tools/registry/events.ts:228-262`) stages hail publicly and `isEventActive('hail')` activates swath math (`agronomy.ts:927-931`). Residual default-seed dormancy is covered by F2's driver recommendation. [S]
- **Former H-04 — no hail damage alert:** RESOLVED. `observe-alerts.ts:1029-1034` emits a hail-damage alert with `enablingTool: 'get_field_microclimate'`; residual pre-event outlook is F4. [S]
- **Former no-floor bug — `hailDamageForField` clamped out-of-swath fields up to regional:** RESOLVED. `weather.ts:1332-1341` multiplies regional × swath × multiplier with no floor. [S]

## Verified working (not findings)

`hailSwathIntensity` (`weather.ts:1287-1329`) is a seeded wind-oriented band; `hailSwathForDay` (`spatial/weather-field.ts:70-104`) computes per-day geometry; `hailDamageFactor` (`yield.ts:416-435`) applies stage-weighted damage to settled yield; per-field intensity differences are real. No runtime probe or artifact regeneration.
