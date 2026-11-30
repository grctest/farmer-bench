# Stage 2 — Guidance

**Verdict:** Partially functional (core tool unreachable). **Evidence class:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `observe.ts#get_corn_mrtn_n_rate_band:678`; `#get_soybean_nitrogen_guidance` | one entry, phase `*` | source-verified |
| Reachable | `registry.ts:594-631` generated closed schema; `tool-validation.ts:59-68` | **FAIL**: `previousCropId` absent from vocabulary → `VALIDATION_ERROR` | source-verified |
| Executed | `dispatcher.ts:1291` | handler never reached with required arg | source-verified |
| Effective | `observe.ts:793-847`; `registry-work-orders.ts:1113` | credit disclosure present, builder uses separate path | source-verified |
| Observable | `observe.ts:846-847` `limitation`/`provisional` | discloses unmodelled credits | source-verified |
| Settled | read-only | n/a | source-verified |
| Repeatable | blocked | n/a | source-verified |

## Complete trace

`get_corn_mrtn_n_rate_band` (`observe.ts:678-852`) needs `previousCropId` (`stringArgAny(...,'previousCropId','previous_crop')`, `:686-690`) yet declares no `inputSchema`; the generated closed schema omits both keys. `get_soybean_nitrogen_guidance` is field-scoped and reachable. The read tool subtracts the latest valid nitrate credit from band bounds (`:793-800`), reports manure/legume/OM as `appliedToBand:false` (`:834-845`), while the work-order builder calls `authoritativeCreditedNRecommendation` (`registry-work-orders.ts:1104-1113`). `SOYBEAN_NITROGEN_CREDIT_BAND`/`ALFALFA_NITROGEN_CREDIT_BANDS` are unused. Findings: **V29-04 (High)**, V29-02 (Low), V29-03 (Low).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
