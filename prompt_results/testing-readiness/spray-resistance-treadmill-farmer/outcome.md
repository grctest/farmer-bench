# Outcome (treadmill economics)

Checks whether repeated spraying degrades yield/quality/score or is a free-repeating path.

## Documented intent
- `lat.md/scoring.md`, `lat.md/precision-agronomy.md`: resistance, drift and safety exposure should make the treadmill net-negative.

## Current source / artifact
- Resistance trajectory and degradation are wired into `agronomy.ts`; drift complaints and exposure resolution are wired. `[source-verified]`.
- Published reference seeds 1–3 are all `profitable:false`. `[committed-artifact]`.

## Finding
No free-repeat path reproduced in source: resistance, hygiene cost, complaints and exposure all have live callers. `[source-verified]`. The residual free paths are the two advisory gates in SR-1/SR-3, not an unbounded efficacy bypass.

## Verdict
Treadmill has cost: **pass** (with SR-1/SR-3 caveats).
