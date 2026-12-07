# Stage 6 — Yield effect and uniformity

**Verdict: Fully functional.** Live soil-water stress reaches yield; clogged/uneven pivots reduce delivered water and post a notice.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Advisory helper | `yield.ts#waterStressFactor` (alias `waterStress` at `:180`), no production caller | `engine/yield.ts:94`, `:180` | source-verified |
| Live helper | `soil.ts#waterStress` used by agronomy/automation/spatial/observability | `engine/soil.ts:667`; `engine/agronomy.ts:1942`; `engine/automation.ts:544` | source-verified |
| Uniformity | ≥85 → 1, else `max(0.5, 0.55+pct/200)` | `engine/water-rights.ts:883` | source-verified |
| Walk inspection | clogged <70, missed share, recommendation | `engine/water-rights.ts:904` | source-verified |
| Applied | folded into `deliveryFactor` | `engine/water-rights.ts:1728-1748` | source-verified |
| Notice | `PIVOT_UNIFORMITY` | `engine/water-rights.ts:1854-1871` | source-verified |
| Inspect tool | `inspect_pivot` reads/records uniformity, service clears clogs | `tools/registry/field-work.ts:487` | source-verified |
| Service | +8 uniformity for 6,000¢ | `engine/water-operations.ts:600`, `:61`, `:70` | source-verified |
| VRI | bounded 0.5..1.5 per known zone | `engine/variable-irrigation.ts:78`, `:136` | source-verified |
| Sensor advice | noisy, probe-conditioned, hidden moisture never revealed | `engine/sensor-irrigation.ts:197`; `tools/registry/crop-animal-expansion.ts:296` | source-verified |

## Trace

Confirmed from source: the `yield.ts` stress helper is advisory, the `soil.ts` one is live. A clogged pivot lowers the uniformity factor (floor 0.5), so the same pumped surface water produces less effective soil water, costing yield, and the pivot notice discloses the missed share. VRI zone factors are also applied at settlement.
