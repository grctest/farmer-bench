# Stage 4: Best and worst use

Entity `lime`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Best use | On an acid soil, lime moves pH toward 6.8, and `phQualityFactor` is 1 inside [6, 7] and falls to 0.7 at pH 5 (`src/farmbench/engine/soil.ts:715-744`). | source-verified |
| Best use: incorporation | An explicit `incorporationPlanned: true` credits the full rate curve at once (`src/farmbench/engine/crop-operations.ts:753-761`). | source-verified |
| Worst use: over-application | The order path refuses at pH ≥ 7 (`src/farmbench/tools/registry-work-order-lime.ts:169-175`); `applyLime` itself caps at 8.5 (soil.ts:729). | source-verified |
| Worst use: stale | Untested lime older than the within-horizon window retains a 3 % grading drag through `limeStalenessYieldFactor` (`src/farmbench/engine/soil-grading.ts:443-510, 533-558`), applied at harvest (`src/farmbench/engine/crop-completion-harvest.ts:700`). | source-verified |
| Waste | Applying lime above the sufficiency band is warned as "unlikely to pay" (`src/farmbench/tools/registry-work-order-lime.ts:210-215`), and the pH ceiling blocks the extreme. | source-verified |
| Window | No seasonal lime window; only the phase gate and pH ceiling. | source-verified |
| Observability | `get_nutrient_status` reports pH, lime status and sufficiency band (`src/farmbench/tools/registry/observability.ts:2558-2647`); field status reports staleness. | source-verified |

## Trace

- Public tools: `apply_lime`, `get_nutrient_status`, `get_field_status`.
- Engine mutation: pH (`src/farmbench/engine/soil.ts:715-731`), staleness stamp (`src/farmbench/engine/crop-operations.ts:785-799`).
- Persisted state: `field.lime`, soil pH.
- Observation/alert: sufficiency band (`src/farmbench/tools/registry/observability.ts:2564-2570`), staleness flag (`src/farmbench/engine/observe-alerts.ts:3220-3235, 3295`).

## Findings

- **L-4 (Low):** `applyLime` moves pH toward 6.8 in both directions, so a lime pass at pH 6.9 slightly *lowers* pH, even though the order gate allows anything below 7 (`src/farmbench/engine/soil.ts:723-730`; `src/farmbench/tools/registry-work-order-lime.ts:169-175`). The effect on quality is nil inside [6, 7], but the sign is wrong for a lime application.

## Stage verdict

**Partial.** Good versus bad use does differ (pH correction versus staleness drag and blocked over-liming), but the worst-case over-application path is mostly bounded by the pH gate and the surface-credit shortfall from L-1 weakens the "best" path.
