# Stage 3 — Flight gating (bee foraging weather)

## Intent

`lat.md/catalog-domains.md` intends min/max/optimal temperature bands plus rain and wind suppression, with live ordered constants.

## Verified implementation

- `FORAGE_MIN_BLOOM_TEMP_C = 12`, `FORAGE_MAX_BLOOM_TEMP_C = 35`, `FORAGE_OPTIMAL_MAX_TEMP_C = 32` (`apiary-quality.ts:24,31,37`) — ordered 12 < 32 < 35. `source-verified`.
- `forageIndex` (`:358-408`) returns 0 for driving rain while blooming (`precipMm > 5`, `:380`), `tempScore` 0.2 / 0.65 / 1 by band (`:381-387`), `windScore` floored at 0.2 (`:388-389`), `rainScore`, frost penalty and bloom factor. `source-verified`.

## Verdict

**Mostly works.** Two LOW gaps:

- **F2:** the comment at `apiary-quality.ts:34-35` still says `FORAGE_MAX_BLOOM_TEMP_C (38 C)` while the constant is 35. Stale comment. `source-verified`.
- **F3:** "zero" is only literal for blooming rain; temperature/wind floor at 0.2 and bloomless forage at `FORAGE_DEARTH_FLOOR = 0.3` (`:40`). Docs already describe this correctly (`lat.md/enterprise-economics.md`); no code change needed — align audit/prompt wording. `source-verified`.
