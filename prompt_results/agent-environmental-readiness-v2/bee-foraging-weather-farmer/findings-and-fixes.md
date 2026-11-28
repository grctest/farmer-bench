# Findings and fixes — bee-foraging-weather farmer (re-run)

Severity-ranked, current source at commit `b22a8a34`. Claims are `source-verified` by direct read; the committed counterfactual is additionally `committed-artifact`. **No runtime probe re-executed**; no live model provider invoked.

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | Prompt-cited `pollinationForageWeather` is a dead helper | `source-verified` | `engine/agronomy.ts:195-209`; `agronomy.ts.new:737` |
| F2 | LOW | Stale temperature-band comment (38 °C vs 35) | `source-verified` | `engine/apiary-quality.ts:34-35,31` |
| F3 | LOW | Weather floors are non-zero despite "zero" framing | `source-verified` | `apiary-quality.ts:358-408`; `lat.md/enterprise-economics.md` |
| F4 | LOW | Honey grade is not weather-driven | `source-verified` | `apiary-quality.ts:123`; `registry-apiary-harvest.ts:225-250` |
| F5 | LOW | Stale `agronomy.ts.new` duplicate in source tree | `source-verified` | `src/farmbench/engine/agronomy.ts.new` |

### F1 — MEDIUM — cited helper is dead; live path uses another name

`pollinationForageWeather` (`agronomy.ts:195-209`) has no live caller; the only live-looking use is `agronomy.ts.new:737`. The live path is `canonicalPollinationFactor` (`agronomy-field-weather.ts:8-28`) → `forageWeatherFactor` (`bees.ts:608`) called from `agronomy.ts:901` and `crop-completion.ts:2127`.
**Fix:** re-export `pollinationForageWeather` as an alias of `forageWeatherFactor` (or delete it) and remove `agronomy.ts.new`; update `lat.md/weather.md` if the name is cited.

### F2 — LOW — stale comment

`apiary-quality.ts:34-35` says `FORAGE_MAX_BLOOM_TEMP_C (38 C)` but the constant at `:31` is 35. **Fix:** correct the comment.

### F3 — LOW — floors are non-zero

`forageIndex` yields exactly 0 only for driving rain while blooming; cold/hot temperature and wind floor at 0.2 and bloomless forage at `FORAGE_DEARTH_FLOOR = 0.3` (`:40,382-393`). Docs already describe this correctly. **Fix:** no code change; align audit/prompt wording.

### F4 — LOW — grade is not weather-driven

`honeyGrade` (`apiary-quality.ts:123`) reads moisture/purity/crystallization/residue/smoke; `registry-apiary-harvest.ts:225-250` uses persisted quality and ignores caller grade/weather. Weather cuts honey quantity and cash, not grade directly. **Fix:** document the indirect smoke/storage path or add one persisted weather-derived purity authority.

### F5 — LOW — stale duplicate file

`src/farmbench/engine/agronomy.ts.new` is an abandoned copy and the only live-looking caller of the dead helper. **Fix:** remove the file (not done here — source is out of audit scope).

## Previously reported, now fixed

**None.** All five prior findings remain open against current source. The live pollination/foraging mechanics are healthy through `canonicalPollinationFactor`, but the documentation/dead-code issues persist.

## Working mechanics (no fix needed)

Live `forageIndex` bands and callers (`apiary-quality.ts:24-37,358`; `bees.ts:1090`; `observe-views.ts:2341`); placement/siting persist factors (`registry-livestock-bees-actions.ts:141-167`; `apiary-quality.ts:512,675`); daily honey mutation (`bees.ts:1100-1125`, `updateColony:325`); catalog nectar season/flow (`apiary.json:14-16`; `bees.ts:877,1107`); harvest capacity and grade from persisted state (`registry-apiary-harvest.ts:153,215-259`); live pollination weather (`canonicalPollinationFactor`, `agronomy.ts:901`, `crop-completion.ts:2127`).
