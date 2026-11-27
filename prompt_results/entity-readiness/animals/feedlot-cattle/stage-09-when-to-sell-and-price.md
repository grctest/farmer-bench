# Stage 9 — When to sell, and price by quality (feedlot)

Intent: sell near 650 kg/180 d; lower grade or withdrawal reduces/blocks price; no flat 210¢ override.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Sale gate | source-verified | `livestockSaleGate:274+` with maturity/withdrawal/standstill checks. |
| Cull class | source-verified | `cullClassForHerd:1400-1422` feedlot branch: `ready` when weight share 0.7–1.4 and healthy; `not_ready` otherwise with `monthsLate`. |
| Price by grade | source-verified | catalog 210¢/lb × grade discounts from `beefCarcassGrade`; caller overrides ignored. |
| Settlement once | source-verified | sale handlers post ledger once; no dispatcher probe. |

## Works / gaps
Readiness and grade state-derived; no seeded proof of once-only settlement.

## Fix / regression
Expose `marketReady`, `grade`, `quoteCentsPerLb` in observation. +: 650 kg healthy → prime quote; −: withdrawal/disease → blocked or downgraded.
