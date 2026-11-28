# Stage 3 — Nitrogen to protein

Design intent: nitrogen-derived protein must be stored on the harvested lot and reach its grade.

Current source: `barleyProteinPctFromNitrogen` is defined at `engine/crop-nutrients.ts:127` (not `crop-completion.ts`, despite the prompt citation — F16-05). Live callers: `crop-completion.ts:1806` (harvest), `crop-operations.ts:347`, `observability.ts:643,1971` (pre-harvest previews). At harvest, `proteinPct` is computed from `nitrogenRateLbAc`, `nitrogenTiming` and `soilNSupplyLbAc` (`crop-completion.ts:1803-1815`) and passed to `maltingBarleyQuality` (`:1816-1821`), whose `valueFactor`/`grade` become `maltingFactor`/`maltingGrade` (`:1822-1823`). The realized test weight is stored on the lot at `:2229`.

Verdict: **works.** Nitrogen-derived protein is persisted on the lot (`maltingProteinPct`, `maltingGrade`) and reaches the graded sale. [source-verified]
