# Stage 2 — Risk score

Does `binDustFireRisk` turn hot humid grain into a real, actionable score?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_bin_safety_status` and observation view |
| Reachable | Yes | called by status tool and `observe-views.ts:1899` |
| Executed | Yes | `binDustFireRisk` (`src/farmbench/engine/bin-entry.ts:156-170`) |
| Effective | Yes | rises with moisture, warmth, wet hours and RH |
| Observable | Yes | 0-100 index |
| Settled/durable | Yes (drives loss gate) | compared to `BIN_DUST_FIRE_LOSS_THRESHOLD` (`bin-entry.ts:344-347`) |
| Repeatable/economical | Yes | deterministic |

## Trace

- `base = mycotoxinRiskIndex(moisture, temp, wetHoldingHours)` (`bin-entry.ts:162-166`).
- `humidityFactor` = 1.15 at RH ≥ 70, 0.9 below 40, else 1 (`bin-entry.ts:167-169`).
- Thresholds: advisory 40, loss 60 (`bin-entry.ts:141-143`).
- `mycotoxinRiskIndex` = `wetness * warmth * hours * coefficient`, clamped 0-100
  (`src/farmbench/engine/drying.ts:918-962`).

## What works

The score is real and monotone in the dangerous variables; it is the same curve that gates loss, so
the advisory and the consequence cannot disagree.

## What is broken or missing

`binDustFireRisk` calls `mycotoxinRiskIndex` without a `MycotoxinRiskContext`
(`bin-entry.ts:162-166`), while the sale-grade risk path supplies the crop's catalog handling profile and
aeration equilibrium (`drying.ts:890-962`). A crop with a low safe-storage ceiling or light test weight
is therefore under-scored at entry time relative to how it is graded at sale. See F-51-M1.

## Fix

Resolve the lot's handling profile (and equilibrium moisture when known) and pass it as the fourth
argument to `mycotoxinRiskIndex`, exactly as the storage-risk readout does.

## Source symbols

`src/farmbench/engine/bin-entry.ts#binDustFireRisk`,
`src/farmbench/engine/drying.ts#mycotoxinRiskIndex`. Evidence class: source-verified.
