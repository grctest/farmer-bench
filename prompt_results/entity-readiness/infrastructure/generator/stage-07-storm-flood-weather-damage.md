# Stage 7 — Storm, flood and weather damage

**Stage verdict:** Partial
**Findings:** F-02, F-05
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Damage function | `infrastructure-assets.ts#applyStructureWeatherDamage 1001-1145` | source-verified |
| Caller | `events.ts 818-832` | source-verified |

## Complete trace

- **Exposed:** assetIds accepted
- **Reachable:** seeded storm severity
- **Executed:** caller omits ids → asset loop skips
- **Effective:** no condition change from storm
- **Observable:** `STRUCTURE_STORM_DAMAGE` notice
- **Settled:** single write-down when applied
- **Repeatable:** event id prevents double hit

## Fix / next step

Pass asset ids from events.ts; accept infrastructure ids in the flood tool.
