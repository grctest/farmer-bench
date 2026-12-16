# Stage 5 - Sufficiency (pH quality into growth and yield)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_nutrient_status`, `get_field_status` registered. |
| Reachable | pass | Read-only. |
| Executed | pass | `src/farmbench/engine/soil.ts#phQualityFactor` and `#nutrientSufficiency` are consumed by `src/farmbench/engine/agronomy.ts#createAgronomySystem` in the growth path. |
| Effective | pass | A pH change persists on the soil and alters the quality/sufficiency channel, so production changes rather than only a recommendation. |
| Observable / recoverable | pass | Nutrient status publishes sufficiency.
| Settled / durable | pass | Soil pH persists across ticks.
| Repeatable / economical | pass | Per-season.

## Trace

- Engine: `phQualityFactor`, `nutrientSufficiency`, `createAgronomySystem`, `applyLime`.
- Persisted state: `field.soil.ph`.
- Observation/alert: nutrient status.
- Ledger/NAV: yield -> growing crop value.
- Exact symbols as above.

## Notes

No defect found; the fixed soil-class ceiling stays separate from pH sufficiency.
