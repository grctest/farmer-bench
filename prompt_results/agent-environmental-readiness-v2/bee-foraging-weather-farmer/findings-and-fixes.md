# Findings and fixes — bee-foraging-weather farmer (re-run against current source)

Severity-ranked against working tree `b170effb`. Every claim is `source-verified` by direct read unless additionally labeled `runtime-probed` or `committed-artifact`. **A finding is listed as open only if it still reproduces against current source; resolved items are moved to the table at the bottom.**

**Verdict:** Forage-index and forage-weather factors are live and suppress nectar; pollination has a live canonical path. 5 open findings (1 medium, 4 low) are dead-code, stale-comment and documentation/wording issues; no prior finding resolved.

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | Prompt-cited `pollinationForageWeather` is a dead helper; live path uses another name | [source-verified] | `engine/agronomy.ts:194; engine/agronomy-field-weather.ts:8-28; engine/bees.ts:613; engine/agronomy.ts.new:143,737` |
| F2 | **LOW** | Stale temperature-band comment (38 C vs 35) | [source-verified] | `engine/apiary-quality.ts:31-37` |
| F3 | **LOW** | Weather floors are non-zero despite 'zero' framing | [source-verified] + [runtime-probed] | `engine/apiary-quality.ts:358-408,40; engine/bees.ts:613-637` |
| F4 | **LOW** | Honey grade is not weather-driven | [source-verified] | `engine/apiary-quality.ts:123,650; tools/livestock/registry-apiary-harvest.ts:225-253` |
| F5 | **LOW** | Stale `agronomy.ts.new` duplicate in source tree | [source-verified] | `src/farmbench/engine/agronomy.ts.new:143,737` |

### F1 — MEDIUM — Prompt-cited `pollinationForageWeather` is a dead helper; live path uses another name

`pollinationForageWeather` (`agronomy.ts:194`) has no live caller; its only live-looking use is in the stale `agronomy.ts.new:737`. The live path is `canonicalPollinationFactor` (`agronomy-field-weather.ts:8-28`) -> `forageWeatherFactor` (`bees.ts:613`), called from `agronomy.ts:878` and `crop-completion-harvest.ts:1004`.

**Fix:** Re-export `pollinationForageWeather` as an alias of `forageWeatherFactor` (or delete it) and remove `agronomy.ts.new`; update `lat.md/weather.md` if it cites the name.

### F2 — LOW — Stale temperature-band comment (38 C vs 35)

The comment at `:34-35` says `FORAGE_MAX_BLOOM_TEMP_C (38 C)` but the constant at `:31` is 35 (and optimal max is 32). The constants are ordered and live; only the comment is wrong.

**Fix:** Correct the comment to 35 C.

### F3 — LOW — Weather floors are non-zero despite 'zero' framing

`forageIndex` returns exactly 0 only for driving rain while blooming (`:380`). Cold/hot temperature floors at 0.2 (`:382-384`), wind floors at 0.2 (`:389`), and bloomless forage uses `FORAGE_DEARTH_FLOOR = 0.3` (`:40,393`). `forageWeatherFactor` likewise floors at ~0.13 in cold/windy conditions. Docs describe this correctly; prompt wording can imply a total outage.

**Fix:** No code change; align audit/prompt wording with the bounded-floor design.

### F4 — LOW — Honey grade is not weather-driven

`honeyGrade` reads moisture, floral purity, crystallization, residue and smoke; the harvest tool grades from persisted hive state (`registry-apiary-harvest.ts:226-232`) and ignores caller grade/forage weather. Weather cuts honey quantity and cash, not grade directly (storage temperature is a separate graded path).

**Fix:** Document the indirect smoke/storage path, or add one persisted weather-derived purity authority.

### F5 — LOW — Stale `agronomy.ts.new` duplicate in source tree

`agronomy.ts.new` is an abandoned copy and the only live-looking caller of the dead helper (F1). It is not imported by the compiled source.

**Fix:** Remove the file (not done here — source is out of audit scope).

## Previously reported — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| All five prior findings | STILL OPEN — dead helper, stale comment, floors, grade-independence and duplicate file all reproduce against current source. | [source-verified] + [runtime-probed] |
| Foraging counterfactual present | RESOLVED — lens at `lifecycle-drivers-environmental.ts:875`, present in committed reference. | [committed-artifact] + [source-verified] |

## Working mechanics (no fix needed)

- Live `forageIndex` bands and callers (`apiary-quality.ts:24-37,358`; `bees.ts:1091`).
- Placement/siting persist factors; weather is resolved with `weatherForRunDay` (`bees.ts:870`).
- Daily honey gain mutates with the forage factor (`bees.ts:1090+`).
- Harvest capacity and grade derive from persisted state (`registry-apiary-harvest.ts:153,225-253`).
- Live pollination weather via `canonicalPollinationFactor` (`agronomy.ts:878`, `crop-completion-harvest.ts:1004`).
