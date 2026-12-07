# Stage 6 — Yield effect and uniformity

**Verdict: Fully functional.** The live stress path reaches yield and uniformity reduces delivery.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Advisory | `yield.ts#waterStressFactor` (alias `waterStress`), no production caller | `engine/yield.ts:94`, `:180` | source-verified |
| Live | `soil.ts#waterStress` used by agronomy/automation/spatial/observability | `engine/soil.ts:667`; `engine/agronomy.ts:1942`; `engine/automation.ts:544` | source-verified |
| Uniformity | ≥85→1 else `max(0.5, 0.55+pct/200)` | `engine/water-rights.ts:883` | source-verified |
| Walk | clogged <70; missed share | `engine/water-rights.ts:904` | source-verified |
| Applied | in `deliveryFactor` | `engine/water-rights.ts:1728-1748` | source-verified |
| Notice | `PIVOT_UNIFORMITY` | `engine/water-rights.ts:1854` | source-verified |
| Inspect | `inspect_pivot` | `tools/registry/field-work.ts:487` | source-verified |
| VRI | bounded zone factors | `engine/variable-irrigation.ts:78`, `:136` | source-verified |
| Sensor advice | noisy, probe-conditioned | `engine/sensor-irrigation.ts:197` | source-verified |

## Trace

Confirmed: `yield.ts#waterStressFactor` is advisory; `soil.ts#waterStress` is the live authority. A clogged pivot lowers effective water and thus yield, and the pivot notice exposes the missed arc share.
