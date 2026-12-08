# Stage 3 — Hail swath

Does localized hail damage a field's panels and structures
(`hailSwathIntensity`, `hailDamageForField`)?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `hailSwathIntensity` (`src/farmbench/engine/weather.ts:1519`), `hailDamageForField` (`1564`) |
| Reachable | Yes | Crops: `agronomy.ts:1693-1722`; structures: `infrastructure-assets.ts:1261-1288`; assets: `:1304-1314` |
| Executed | Yes | On hail event days |
| Effective | Partial | Crops and infrastructure assets use the swath; structures do not |
| Observable | Yes | Storm damage notice (`infrastructure-assets.ts:1346-1358`) |
| Settled | Yes | Condition write |
| Repeatable | Yes | Seeded |

## Per-stage trace

- `hailSwathIntensity` builds a seeded perpendicular band offset and returns
  0..1 inside the band (`weather.ts:1519-1561`).
- `hailDamageForField = regional * swath * riskMultiplier` (`weather.ts:1564-1573`).
- **Crops** consume the swath with the field microclimate location
  (`agronomy.ts:1693-1722`).
- **Structures**: `applyStructureWeatherDamage` is called with `assetIds` but
  no `fieldId` or `structureIds` (`events.ts:1183-1189`; `seed` is passed at
  `:1188` but unused for structures). Inside, when
  `targets.size === 0 && input.fieldId === undefined`, the field filter is
  skipped and every structure takes the full regional `damagePct`
  (`infrastructure-assets.ts:1264-1274`). Only infrastructure assets get the
  swath-localized severity (`infrastructure-assets.ts:1304-1314`).
- Energy installation structures are booked as `id: site.id`
  (`ENERGY-<year>-<n>`) with a generic name (`diversified-enterprises.ts:645-685`),
  so the id/name substring association cannot match them even if `fieldId` were
  passed.

## What works

Panels are damaged and the damage is written to condition/resale; crops and
infrastructure assets are correctly swath-localized.

## What is broken/missing

Panel damage ignores the hail swath entirely: a structure on a field the swath
misses is still hit at full regional severity (H1). The fix needs a real
structure-to-field association first.
