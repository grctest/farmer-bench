# Findings and fixes — compound-disaster campaign farmer (renewed analysis, 2026-11-30 current-source trace)

Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: scheduled wind→hail→flood→replant-squeeze campaign and overlap compounding.

## Current findings

### F1 — Medium [S][A] Profit lens prices machine wear, not a campaign response
`lensCounterfactuals['compound-disaster-campaign-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:800-805`) is `soilLens('machine condition + crop yield', SOUND, WORN, ['recovered','compound-damage'])`, not a paired run that arms the prompted campaign and compares a correct response with a missed one. No profitable reference seed is published for the persona. **Fix:** paired armed-campaign run toggling only playbook response timing, with a measured NAV band and profitable seed. **Positive regression:** the responsive arm NAV > the missed-response arm under the same armed campaign. **Negative regression:** equal-response arms return equal NAV.

### F2 — Low [S] Prompt-cited campaign symbols live in a different module
`COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule` and `activeCompoundDisasters` are defined in `engine/weather-compound-disasters.ts` and re-exported through `engine/weather.ts`; the prompt's `src/farmbench/engine/weather.ts#...` citation resolves only indirectly. **Fix:** cite the defining module or move the definitions into `weather.ts`. **Positive regression:** the prompt path names the defining file directly. **Negative regression:** re-export still resolves for existing callers.

If F2 is treated as documentation-only, F1 is the sole substantive open gap; the campaign, compounding, playbooks and replant mechanics are all live.

## Resolved since the prior audit

- **Former H1 — prompted wind→hail→flood→replant campaign absent:** RESOLVED. `COMPOUND_DISASTER_CAMPAIGNS.wind_hail_flood_replant` (`weather-compound-disasters.ts:132-166`) now defines wind(d0)→hail(d1)→flood(d2)→replant_squeeze(d4); `arm_disaster_campaign` stages campaigns publicly. [S]
- **Former M2 — `order_seed`/`replant_field` paid no-ops:** RESOLVED. `applyPlaybookAssetEffect` (`emergency-response.ts:185-240`) now creates a `seed-replant-*` lot with `REPLANT_SEED_UNITS = 100` and resets a failed stand with `REPLANT_YIELD_FACTOR`; `applyReplantFieldCompletion` (`water-operations.ts:703`) is an unused helper but the playbook path is real. [S]
- **Former M3 — hail/wind/replant never auto-open incidents:** RESOLVED. `events.ts:509-510,806-809` maps `hail → hail` and `wind`/`derecho → wind` to incidents. [S]
- **Former M4 — incident losses ignore compounding:** RESOLVED. `emergency-response.ts:534-569` multiplies `lossPerDayCents × (1 - containment × 0.75) × compoundFactor`. [S]
- **Former M5 — severity collapsed to band midpoint:** RESOLVED. `eventMagnitude` (`events-breadth.ts:56-67`) interpolates within the band from raw severity. [S]
- **Former M6 — hazard count double-counts:** RESOLVED. `activeHazardCount` (`events.ts:1099`) is used at `:655` to de-duplicate fired campaign steps before computing the compound factor. [S]

## Verified working (not findings)

`compoundDisasterSchedule`/`activeCompoundDisasters` resolve sorted shock windows; `events.ts` fires a real event per stage and stamps `compoundFactor`; three incident playbook tools are reachable; real events post ledger expenses and incidents post daily compound-adjusted losses. No runtime probe or artifact regeneration.
