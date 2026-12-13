# Stage 7 — Storm, flood and weather damage

**Result: Partially functional.** Storm and flood damage reach a gate through the same condition/`failed` book with the published caps, but the storm stamp is keyed to the catalog event id so each event family can charge a gate only once per run (H-02); the notice's cents figure also omits asset write-downs (L-02).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Storm caps | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`, `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10` | `src/farmbench/engine/infrastructure-assets.ts:121-128` | source-verified |
| Structure-damage events | `['fire','hail','derecho','blizzard','winter_storm']` | `src/farmbench/engine/infrastructure-assets.ts:113-119` | source-verified |
| Storm-family events | `storm, derecho, hail, blizzard, winter_storm` plus `wind` | `src/farmbench/engine/events.ts:417-435` | source-verified |
| Asset exposure | every registered asset id is passed to `applyStructureWeatherDamage` for each triggered damage event | `src/farmbench/engine/events.ts:1180-1205` | source-verified |
| Storm formula | `damagePct = round(min(40, severity × 40))`; severity clamped to [0,1]; 0 is a strict no-op | `src/farmbench/engine/infrastructure-assets.ts:1326-1335` | source-verified |
| Per-event once | `lastStormDamageEventId === eventId` skips a repeat of the same event | `src/farmbench/engine/infrastructure-assets.ts:1381` | source-verified |
| Hail realism | field-scoped asset severity scaled by `hailSwathIntensity` when a seed exists | `src/farmbench/engine/infrastructure-assets.ts:1382-1392` | source-verified |
| Failure promotion | condition ≤20 → `failed` with failure date | `src/farmbench/engine/infrastructure-assets.ts:1393-1412`, `:1288-1301` | source-verified |
| Flood exposure | only on Night with an active flood event **and** an open flood incident; cap 15 + runoff bonus ≤10 | `src/farmbench/engine/events.ts:1206-1227`; `src/farmbench/engine/infrastructure-assets.ts:1763-1774` | source-verified |
| Flood protection | `protect_flood_assets` stamps machines, structures and infrastructure assets; protection is consumed by one exposure night | `src/farmbench/tools/registry/infrastructure.ts:815-908`; `src/farmbench/engine/infrastructure-assets.ts:1680-1745`, `:1876-1893` | source-verified |
| Flood once + failure | per-event id stamp and `failedAssetStamp` on the asset | `src/farmbench/engine/infrastructure-assets.ts:1891-1910` | source-verified |
| Shared book | both paths write `conditionPct` and the same `failed` flag consumed by theft/pasture/NAV; `applyInfrastructureServiceDerates` runs after | `src/farmbench/engine/infrastructure-assets.ts:1418`, `:1923` | source-verified |

## Trace

Events tick → a triggered storm-family or structure-damage event → `applyStructureWeatherDamage` (all asset ids) lowers each gate's condition by the capped amount, stamps the event id and may promote it to failed → `applyInfrastructureServiceDerates` refreshes field factors. On a Night with an active flood and an open flood incident, `applyFloodAssetExposure` charges unprotected gates up to 15 points (plus persisted-runoff bonus) unless protected, consuming the protection. Storm-damaged condition reaches NAV through the infrastructure bucket and reaches theft/pasture through the `failed` flag; there is no parallel book.

## Finding H-02 (High) — the storm stamp is the catalog event id, not the occurrence

`events.ts:1192-1198` passes `eventId: event.eventId` (the definition id such as `hail`) into `applyStructureWeatherDamage`, which skips an asset whose `lastStormDamageEventId` equals it (`infrastructure-assets.ts:1381`) and stamps it on damage (`:1410`). `EventState` carries a unique occurrence `id` (`EV-<year>-<day>-<phase>-<definition>`) beside the catalog `eventId` (`state/record-state.ts:127-139`), and nothing clears the asset stamp. After the first hail, later hail events never damage that gate again, even after repair; the flood path, which uses `activeFlood.id`, is unaffected. Fix: stamp the occurrence id (keeping the definition id for the hail-swath branch) or clear the stamp on repair/construct. Positive regression: two hail occurrences both write the gate down; negative: replaying one occurrence is a no-op.

## Finding L-02 (Low)

`applyStructureWeatherDamage` accumulates `writeDownCents` only from structures (`infrastructure-assets.ts:1351-1354`) while `damagedAssetIds` lists assets. The `STRUCTURE_STORM_DAMAGE` notice therefore reads "… damaged N structure(s) and M infrastructure asset(s): Xc write-down" where X excludes the asset loss. Fix: include the asset condition write-down (or report it as a separate field). Regression: one hail event on a 100-condition gate reports a positive asset write-down matching the NAV delta.

## Not re-probed

Whether a given seed actually triggers a damaging storm or flood for a gate is seeded runtime behaviour and was not re-probed; the reachability argument rests on catalog probabilities (`lat.md/weather.md#Daily weather`, `lat.md/environmental-systems.md#Weather, physics and reachability`).
