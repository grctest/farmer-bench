# Findings and fixes — weather damage to panels

Ranked by severity. Evidence class in brackets. Seed 42 / standard diversified
farm / 365 days; runtime not re-probed.

## H1 [High] Panel/structure storm exposure is farm-wide and swath-blind

- Evidence: source-verified. `src/farmbench/engine/events.ts:1183-1189` calls `applyStructureWeatherDamage` with `assetIds` only (no `fieldId`, `structureIds` or `seed`); `src/farmbench/engine/infrastructure-assets.ts:1264-1274` then skips the field filter and applies full regional `damagePct` to every structure. Infrastructure assets do use the swath (`infrastructure-assets.ts:1304-1314`), and crops do too (`src/farmbench/engine/agronomy.ts:1693-1722`).
- Why: the seeded hail swath is meant to spare fields kilometres apart (`weather.ts:1513-1560`), but a solar structure on a spared field is still destroyed. Siting and microclimate (`locationM`) cannot reduce panel exposure, so the "weather-damage" persona has no defensive lever.
- Exact fix: in `events.ts`, pass `fieldId`/`seed` per structure group, or resolve each structure's owning field and compute `hailSwathIntensity({ seed, day, fieldId, locationM })` as a per-structure severity multiplier (mirroring `infrastructure-assets.ts:1304-1314`). For energy structures, match by the `energyUse.fieldId` seam on the field rather than by id/name substring.
- Positive regression: hail day where the swath is 0 on the solar field but 1 on a near field → crops on the near field damaged, panel condition unchanged.
- Negative regression: swath 1 on the solar field → panel condition falls and settlement capacity factor drops.

## M1 [Medium] Calibrated extremes are largely advisory metadata

- Evidence: source-verified. `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:315-399`); `extremeEnabled` has one caller, for `heat_dome` (`src/farmbench/engine/events.ts:646`); `derecho`/`heat_dome` are `aspirational` with unreachable declared triggers (`calibrated-weather.ts:326-330`, `358-362`); live-hazard enforcement is opt-in (`lat.md/weather.md:15`).
- Why: the "extreme signal" the agent reads is honest but mostly descriptive; actual frequency comes from the event catalog, so the calibrated return intervals do not govern risk.
- Exact fix: either drive `rollEvents` probabilities from `extremeAnnualProbability`, or mark the outlook explicitly as "catalog-driven, calibrated bands informational" in `get_extreme_outlook`.
- Positive regression: a 1-in-3 hail band yields ~1/3 annual hail probability in the drawn events.
- Negative regression: disabling an extreme id removes it from the drawn set.

## M2 [Medium] Fire structure damage is not stamped as storm damage

- Evidence: source-verified. `src/farmbench/engine/events.ts:1046-1053` writes condition via `applyStructureConditionWrite` but sets no `stormDamagePct`, `lastStormDamageDay` or `cause`, unlike weather (`infrastructure-assets.ts:1281-1287`) and flood (`1737-1754`).
- Why: downstream observation/repair prompts keyed on storm-damage fields will not surface the burned structure, so the agent may miss the loss.
- Exact fix: return `{ ...applyStructureConditionWrite(...), stormDamagePct: damage, lastStormDamageDay: clock.day, cause: 'fire' }` in the structure map.
- Positive regression: fire event → structure shows `stormDamagePct > 0` and a repair prompt.
- Negative regression: no fire → no storm-damage stamp.

## L1 [Low] Stale claim: fire bypasses the canonical resale write

- Evidence: source-verified (contradicted). `events.ts:1049` calls `applyStructureConditionWrite`, which recomputes resale (`machinery.ts:521-533`).
- Why: the prompt's caveat is no longer accurate for the structure fire path; recorded so later readers do not chase a fixed bug.
- Exact fix: none in code; update the design note if it repeats the claim.
- Positive regression: n/a (documentation).
- Negative regression: n/a.
