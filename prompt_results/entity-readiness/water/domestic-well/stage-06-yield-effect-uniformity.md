# Stage 6 — Yield effect and uniformity

**Verdict: Fully functional.** Water stress reaches yield through live code, and pivot uniformity/clogging visibly reduces delivered water and raises a notice.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Advisory stress helper | `yield.ts#waterStressFactor`, re-exported as `waterStress` alias at `yield.ts:180`; **no production caller** (only public barrel/validity) | `engine/yield.ts:94`, `:180` | source-verified |
| Live stress | `soil.ts#waterStress` consumed by agronomy, automation, spatial health, observability | `engine/soil.ts:667`; `engine/agronomy.ts:1942`; `engine/automation.ts:544`; `engine/spatial-nutrients-spray-health.ts:480` | source-verified |
| Uniformity factor | ≥85% → 1; else `max(0.5, 0.55 + pct/200)` | `engine/water-rights.ts:883` | source-verified |
| Walk inspection | clogged below 70%; under-watered share + recommendation | `engine/water-rights.ts:904` | source-verified |
| Applied | `uniformityPct = effectData.uniformityPct ?? field.pivotUniformityPct`, folded into delivery | `engine/water-rights.ts:1728-1748` | source-verified |
| Notice | `PIVOT_UNIFORMITY` with missed share | `engine/water-rights.ts:1854-1871` | source-verified |
| Pivot inspection tool | `inspect_pivot` records metered uniformity and service | `tools/registry/field-work.ts:487-519` | source-verified |
| Service pivot | +8 uniformity for 6,000¢ | `engine/water-operations.ts:600`; `:61`, `:70` | source-verified |
| Variable irrigation | bounded per-zone factors; rejected outside 0.5..1.5 or unknown zone | `engine/variable-irrigation.ts:78`, `:100`, `:136` | source-verified |
| Sensor advice | noisy moisture reading; error shrinks with an installed probe; hidden moisture never returned | `engine/sensor-irrigation.ts:197`; `tools/registry/crop-animal-expansion.ts:296` | source-verified |

## Trace

Confirmed from source: `yield.ts#waterStressFactor` is advisory-only (the prompt's claim holds), while `soil.ts#waterStress` is the live path into agronomic yield. A clogged pivot lowers `uniformityFactor` (to a 0.5 floor), which lowers `effectiveMm` and hence soil water and downstream yield, and emits `PIVOT_UNIFORMITY`. Field state `pivotUniformityPct` is persisted and written by `inspect_pivot`, machinery service and automation.
