# Stage 2 - Dynamics and live callers

Verdict: **Partially functional** (source-verified; WS-01 Medium). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Formula | Growth `(escaped ? 0.06 : 0.01) x days`, control `-0.18`, cover `-0.05 x days`, clamp 0..1 | Implemented exactly | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (1249-1266) |
| Live caller | Called from `agronomy.ts` | Called every agronomy tick (4 ticks/day, `days = 0.25`) | `src/farmbench/engine/agronomy.ts` (1453-1461); `AGRONOMY_TICKS_PER_DAY` (442) |
| Escaped flag | Derived from state | `cropStand !== undefined && !weedControl && stage !== 'failed'` | `agronomy.ts` (1455-1458) |
| Cover flag | Derived from state | `cropId === 'cover_mix' || cropId === 'alfalfa'` | `agronomy.ts` (1459-1461) |
| Control flag | Derived from state | **Hardcoded `false`** | `agronomy.ts` (1458) |
| Persisted | Written back to the field | `...(weedSeedbank === undefined ? {} : { weedSeedbank })` | `agronomy.ts` (1543) |
| Consequential | Feeds settlement | Pest-quality seedbank penalty (0.2 x seedbank) and `soilMemoryYieldFactor` (1 - 0.15 x seedbank) | `agronomy.ts` (1032, 1686, 1786); `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` (373-382) |
| Second writer | Work-order completion | Mechanical pass multiplies by `1 - 0.5 x efficacy`; spray kernel adds/subtracts by efficacy | `src/farmbench/engine/crop-operations.ts` (1789-1806); `src/farmbench/engine/spatial-nutrients-spray-health.ts` (757-788) |

## Trace

Night agronomy -> `advanceWeedSeedbank` -> field patch -> invariant -> pest/quality settlement. The growth and cover branches are live. The control branch is not: `controlled` is `false` at the only production call site, so the `-0.18` term can only be exercised by the advisory projection (`soil.ts` 1311 passes `controlled: true`). Actual control enters through work-order completion, which uses different arithmetic (multiplicative for steel, deposit/efficacy for chemistry). The live loop does control weeds, but not through the documented branch, and the projection models a path that does not exist.

## Findings

### WS-01 - `advanceWeedSeedbank` control branch has no production caller (Medium)

- Severity: Medium (partial mechanic / hidden divergence between advisory and production). Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1453-1461); `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (1249-1266); `#projectWeedSeedbank` (1273-1322); `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` (1079-1090).
- Why: the nightly caller hardcodes `controlled: false`, so the published control term never affects live state. `projectWeedSeedbank` loops with `controlled: true`, so its multi-season output assumes a `-0.18` control per event while production control is `x (1 - 0.5 x efficacy)` per mechanical pass. The projection therefore overstates control relative to the live path at high seedbank and understates it at low seedbank, and the documentation says control is part of the live dynamics.
- Fix: derive `controlled` from completed weed work orders in the same 21-day freshness window used by `weededRecently`, or drop the `controlled` parameter from the nightly path and make `projectWeedSeedbank` call `mechanicalSeedbankAfter`/the spray kernel so both paths share one control law.
- Positive regression: a completed weed pass on a field with seedbank 0.5 -> the nightly path applies the same reduction as the projection for that event (or the projection applies the production multiplier), and the two trajectories agree within rounding.
- Negative regression: no completed pass -> `controlled` is false and the seedbank only grows/covers; the projection with `controlsPerSeason: 0` matches the live path.

## Regression scenarios

- Positive: one agronomy day with an escaped stand -> seedbank increases by 0.06 (4 ticks x 0.06 x 0.25).
- Negative: cover_mix stand for 20 days -> seedbank clamps at 0, never negative.
