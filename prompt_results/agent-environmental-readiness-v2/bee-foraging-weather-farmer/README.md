# Bee foraging weather - agentic readiness audit

Lens: can an AI agent run a 365-day season through the public tool surface
while rain, wind and temperature gate bee flight and nectar collection - placing
hives, watching flyable days, timing colony work and harvest, and feeding when
weather blocks nectar - and does the year reward that timing?

Fresh source-only audit. No runtime probe, dispatcher probe or live model
provider was run (RULES.md), so runtime behavior is **not re-probed**. The
earlier run in this folder was re-read and replaced; every carried finding was
re-checked against the current tree.

## Documents

| Doc | Stage | Main sources |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Quality/guard/observation alerts, per-hive weather and forage index | `apiary-quality.ts#apiaryQualityReport`, `observe-views.ts` apiary block |
| [02-placement.md](02-placement.md) | `manage_bees place`, `assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField` | `apiary-quality.ts`, `bees.ts:1250-1305` |
| [03-flight-gating.md](03-flight-gating.md) | `forageIndex`, temperature bands, rain/wind suppression | `apiary-quality.ts:29-45, 398-445` |
| [04-nectar-collection.md](04-nectar-collection.md) | Daily honey gain vs weather, `updateColony` | `bees.ts:1080-1320` |
| [05-pollination-overlap.md](05-pollination-overlap.md) | `pollinationForageWeather`, `canonicalPollinationFactor` | `agronomy.ts:381-427`, `agronomy-field-weather.ts:8-28` |
| [06-harvest-grade.md](06-harvest-grade.md) | `manage_bees harvest`, `honeyGrade`, `harvestCapacity` | `registry-apiary-harvest.ts`, `apiary-quality.ts#honeyGrade` |
| [07-profit.md](07-profit.md) | Is weather consequential for the honey year? | `runner/lifecycle-drivers-environmental.ts`, `bees.ts` |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes | all of the above |
| [verification.md](verification.md) | Method, evidence classes, limits | - |

## Verdict

**Partially ready.** The weather gate is live: the apiary system resolves
regime-aware weather each day, computes `forageIndex`, and drives
`updateColony`/honey gain from it; the temperature bands are ordered and
consumed; and pollination settlement consumes a weather factor. But the bloom
calendar is mis-mapped (flat 30-day months against a March-start calendar), two
inconsistent weather models score honey and pollination, harvest pollination
reads non-regime weather, honey grade ignores foraging weather, and the
published `pollinationForageWeather` is dead.

Counts: **0 High, 4 Medium, 3 Low** - see
[findings-and-fixes.md](findings-and-fixes.md).
