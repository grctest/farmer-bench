# Stage 7 — Storm, flood and weather damage

**Result: Partially functional.** Storm and flood damage reach a pump through the same condition/`failed` book with the published caps, but the storm stamp is keyed to the catalog event id so each event family charges once per run (H-02); the notice's cents figure omits asset write-downs (L-02).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Caps | storm 40, flood 15 (+10 runoff) | `src/farmbench/engine/infrastructure-assets.ts:121-128` | source-verified |
| Damage events | `fire, hail, derecho, blizzard, winter_storm`; storm family plus `wind` | `src/farmbench/engine/infrastructure-assets.ts:113-119`; `events.ts:417-435` | source-verified |
| Asset exposure | every registered asset id is passed per triggered event | `src/farmbench/engine/events.ts:1180-1205` | source-verified |
| Storm formula | `round(min(40, severity × 40))`, severity clamped, 0 is a no-op | `src/farmbench/engine/infrastructure-assets.ts:1326-1335` | source-verified |
| Per-event stamp | `lastStormDamageEventId === input.eventId` skips; stamped on damage | `src/farmbench/engine/infrastructure-assets.ts:1381`, `:1410` | source-verified |
| Event identity | `EventState.id` is unique per occurrence (`EV-<year>-<day>-<phase>-<definition>`); `eventId` is the catalog id | `src/farmbench/engine/state/record-state.ts:127-139`; `events.ts:340-376` | source-verified |
| Hail realism | field-scoped asset severity scaled by `hailSwathIntensity` when seeded | `src/farmbench/engine/infrastructure-assets.ts:1382-1392` | source-verified |
| Failure promotion | condition ≤20 → failed | `src/farmbench/engine/infrastructure-assets.ts:1393-1412`, `:1288-1301` | source-verified |
| Flood | Night with active flood + open incident; per occurrence id; protection consumed; failed stamp | `src/farmbench/engine/events.ts:1206-1227`; `infrastructure-assets.ts:1752-1960` | source-verified |
| Shared book | both paths write the same condition/`failed` state consumed by water service, pasture and NAV | `src/farmbench/engine/infrastructure-assets.ts:1418`, `:1923` | source-verified |

## Finding H-02 (High) — the storm stamp is the catalog event id, not the occurrence

`events.ts:1192-1198` passes `eventId: event.eventId` (e.g. `hail`) into `applyStructureWeatherDamage`, which skips an asset whose `lastStormDamageEventId` equals it (`infrastructure-assets.ts:1381`) and stamps it on damage (`:1410`). Nothing clears the stamp, so after the first hail the pump is immune to every later hail (and likewise fire/derecho/blizzard/winter_storm/storm/wind), even after repair. The flood path uses the occurrence id and is unaffected; structures carry no such stamp. Fix: stamp the occurrence id (keep the definition id for the hail-swath branch) or clear the stamp on repair/construct. Positive regression: two hail occurrences both damage; negative: replaying one occurrence is a no-op.

## Finding L-02 (Low)

`writeDownCents` accumulates only structure losses (`:1349-1354`) while the notice also counts assets (`:1429-1442`), so the printed cents understate a pump hit. Fix: include asset write-downs or publish them separately.
