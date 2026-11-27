# Findings and fixes — bee-foraging-weather farmer

Severity-ranked; all claims **source-verified**, no runtime probe.

## F1 — MEDIUM — Cited `pollinationForageWeather` is a dead helper

`src/farmbench/engine/agronomy.ts:195-209` defines `pollinationForageWeather`, but the only call is in the stale duplicate `src/farmbench/engine/agronomy.ts.new:737`. The live path is `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` → `src/farmbench/engine/bees.ts#forageWeatherFactor`, called from `agronomy.ts:901` and `crop-completion.ts:2127`.
**Fix:** re-export `pollinationForageWeather` as an alias of `forageWeatherFactor` (or delete it) and remove `agronomy.ts.new`; update `lat.md/weather.md:35` if the name is cited there.

## F2 — LOW — Stale temperature-band comment

`src/farmbench/engine/apiary-quality.ts:34-35` says `FORAGE_MAX_BLOOM_TEMP_C (38 C)` but the constant at `:31` is `35`. **Fix:** correct the comment.

## F3 — LOW — Weather floors are non-zero despite "zero" framing

`forageIndex` (`apiary-quality.ts:358-408`) yields exactly 0 only for driving rain while blooming; cold/hot temperature and out-of-band wind floor at 0.2, and bloomless forage at `FORAGE_DEARTH_FLOOR = 0.3`. Docs (`lat.md/enterprise-economics.md:25`) already describe this correctly. **Fix:** no code change; align audit/prompt wording.

## F4 — LOW — Grade is not weather-driven

`honeyGrade` (`apiary-quality.ts:123`) reads moisture/purity/crystallization/residue/smoke; `registry-apiary-harvest.ts:225-250` ignores caller weather/grade args and uses persisted quality. Weather reduces honey *quantity* and cash but not grade directly.
**Fix:** document the indirect smoke/storage path or add a persisted weather-derived purity term with one authority.

## F5 — LOW — `agronomy.ts.new` duplicate in source tree

An abandoned copy of `agronomy.ts` sits at `src/farmbench/engine/agronomy.ts.new` and is the only live-looking caller of the dead helper. **Fix:** remove the file (not done here — source is out of audit scope).

## Working mechanics

Live `forageIndex` bands/callers (`apiary-quality.ts:24-37,358`, `bees.ts:1090`, `observe-views.ts:2295`); placement and siting persist `placementFactor`/`hazardFactor` (`registry-livestock-bees-actions.ts:141-167`, `apiary-quality.ts:512,675`); daily honey mutation (`bees.ts:1100-1125`, `updateColony:325`); catalog nectar season/flow (`apiary.json:14-16`); harvest capacity and grade from persisted state (`registry-apiary-harvest.ts:153,225`); live pollination weather (`canonicalPollinationFactor`, `agronomy.ts:901`, `crop-completion.ts:2127`).
