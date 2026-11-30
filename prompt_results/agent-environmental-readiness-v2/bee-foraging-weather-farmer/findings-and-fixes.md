# Findings and fixes — bee-foraging-weather farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read unless labeled `[runtime-probed]` or `[committed-artifact]`. A finding stays open only if it still reproduces in current source; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Forage-index and forage-weather factors remain live and suppress nectar; pollination has a live canonical path. Five findings remain (1 medium, 4 low) — dead helper, stale comment, bounded-floor wording, non-weather grade and a stale duplicate file. The foraging counterfactual is resolved.

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | MEDIUM | Prompt-cited `pollinationForageWeather` is a dead helper; live path uses another name | `[source-verified]` | `engine/agronomy.ts#pollinationForageWeather`; `engine/agronomy-field-weather.ts#canonicalPollinationFactor`; `engine/bees.ts#forageWeatherFactor` |
| F2 | LOW | Stale temperature-band comment (38 C vs 35) | `[source-verified]` | `engine/apiary-quality.ts:31-37` |
| F3 | LOW | Weather floors are non-zero despite "zero" framing | `[source-verified]` + `[runtime-probed]` | `engine/apiary-quality.ts#forageIndex`; `engine/bees.ts#forageWeatherFactor` |
| F4 | LOW | Honey grade is not weather-driven | `[source-verified]` | `engine/apiary-quality.ts#honeyGrade`; `tools/livestock/registry-apiary-harvest.ts` |
| F5 | LOW | Stale `agronomy.ts.new` duplicate in source tree | `[source-verified]` | `src/farmbench/engine/agronomy.ts.new` |

### F1 — MEDIUM — Dead prompt-cited helper

`pollinationForageWeather` (`agronomy.ts:249`) has no live caller; its only live-looking use is in the stale `agronomy.ts.new`. The live path is `canonicalPollinationFactor` (`agronomy-field-weather.ts`) → `forageWeatherFactor` (`bees.ts`), called from `agronomy.ts` and `crop-completion-harvest.ts`.
**Fix:** re-export `pollinationForageWeather` as an alias of `forageWeatherFactor` (or delete it) and remove `agronomy.ts.new`; update docs that cite the name.
**Regression scenarios:** positive — the named symbol resolves to the live path; negative — a caller following the prompt reaches a function nothing else uses.

### F2 — LOW — Stale comment

The comment at `apiary-quality.ts:34-35` says `FORAGE_MAX_BLOOM_TEMP_C` is 38 C, but the constant is 35 (optimal max 32). The constants are live; only the comment is wrong.
**Fix:** correct the comment to 35 C.
**Regression scenarios:** positive — the comment matches the constant; negative — a reader tunes against a nonexistent 38 C band.

### F3 — LOW — Bounded floors vs "zero" framing

`forageIndex` returns exactly 0 only for driving rain while blooming; cold/hot temperature floors are 0.2, wind floors 0.2, and bloomless forage uses `FORAGE_DEARTH_FLOOR = 0.3`. `forageWeatherFactor` likewise floors near 0.13. Docs describe this correctly; the prompt wording can imply a total outage.
**Fix:** no code change; align audit/prompt wording with the bounded-floor design.
**Regression scenarios:** positive — wording states a floor rather than zero; negative — the agent expects nectar to reach zero on cold/windy days.

### F4 — LOW — Honey grade independent of weather

`honeyGrade` reads moisture, floral purity, crystallization, residue and smoke; the harvest tool grades from persisted hive state and ignores caller grade/forage weather. Weather cuts honey quantity and cash, not grade directly (storage temperature is a separate graded path).
**Fix:** document the indirect smoke/storage path, or add one persisted weather-derived purity authority.
**Regression scenarios:** positive — the docs explain how weather reaches grade indirectly; negative — a reader assumes a bad forage day directly downgrades honey.

### F5 — LOW — Stale duplicate file

`agronomy.ts.new` is an abandoned copy and the only live-looking caller of the dead helper (F1); it is not imported by compiled source.
**Fix:** remove the file (source is out of audit scope).
**Regression scenarios:** positive — the duplicate is gone and grep finds one helper definition; negative — searches keep surfacing a second copy.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| All five earlier bee-foraging findings | STILL OPEN `[source-verified]` + `[runtime-probed]` | F1–F5 above reproduce in current source |
| Foraging counterfactual | RESOLVED `[committed-artifact]` + `[source-verified]` | lens at `lifecycle-drivers-environmental.ts:875` |

## Evidence chain (no fix needed)

Live `forageIndex` bands and callers (`apiary-quality.ts`, `bees.ts`); placement/siting persist factors with `weatherForRunDay`; daily honey gain mutates with the forage factor; harvest capacity and grade derive from persisted state; live pollination weather via `canonicalPollinationFactor` (`agronomy.ts`, `crop-completion-harvest.ts`). No live provider or full suite was run.
