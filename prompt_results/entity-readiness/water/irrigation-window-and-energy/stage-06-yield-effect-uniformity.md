# Stage 6 — Yield effect and uniformity

**Verdict: Fully functional.** The live stress path reaches yield, and uniformity and clogging reduce delivered water with a notice.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Advisory | `yield.ts#waterStressFactor` (alias `waterStress`), no production caller | `engine/yield.ts:94`, `:180` | source-verified |
| Live | `soil.ts#waterStress` | `engine/soil.ts:667`; `engine/agronomy.ts:1942`; `engine/automation.ts:544` | source-verified |
| Uniformity | ≥85→1 else `max(0.5, 0.55+pct/200)` | `engine/water-rights.ts:883` | source-verified |
| Walk | clogged <70; missed share | `engine/water-rights.ts:904` | source-verified |
| Applied | `deliveryFactor` | `engine/water-rights.ts:1728-1748` | source-verified |
| Notice | `PIVOT_UNIFORMITY` | `engine/water-rights.ts:1854` | source-verified |
| Inspect / service | `inspect_pivot`; +8 for 6,000¢ | `tools/registry/field-work.ts:487`; `engine/water-operations.ts:600` | source-verified |
| VRI | bounded zone factors | `engine/variable-irrigation.ts:78`, `:136` | source-verified |
| Sensor advice | noisy, probe-conditioned | `engine/sensor-irrigation.ts:197` | source-verified |

## Trace

Confirmed from source: the `yield.ts` stress helper is advisory; `soil.ts#waterStress` is live. A clogged pivot lowers the uniformity factor (floor 0.5), reducing effective water and yield, with the missed-arc share disclosed in `PIVOT_UNIFORMITY`. VRI zone factors are applied at settlement.
