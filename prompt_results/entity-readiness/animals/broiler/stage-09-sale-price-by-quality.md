# Stage 9 — When to sell, and price by quality (broiler)

Intent: sell near 3.5 kg / 63 d at 130¢/lb; downgrade reduces price; no caller override.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Sale gating | source-verified | `livestockSaleGate:274+` checks standstill, quarantine, withdrawal, certification, maturity; `livestock-sale-gate.ts:360-376` returns specific code + `withdrawalTicksRemaining`. |
| Cull class | source-verified | `cullClassForHerd:1383-1398` treats broiler with layer logic (`spent_hen` when age ≥400 or condition ≤2 or health <70) — broilers market at 63 d, so normal sales are before that threshold. |
| Price by grade | source-verified | catalog 130¢/lb; caller price aliases ignored (`markets.ts:114-116`); grade from `processorDeliveryAcceptance`. |

## Works / gaps
State-derived pricing and gate coverage verified. No dedicated "broiler meat-chicken sale" tool id was confirmed; generic livestock sale path is used. Not dispatcher-probed.

## Fix / regression
Expose `marketReady`, `grade`, `quoteCentsPerLb` in observation. +: day 63 grade A sale at 130¢/lb; −: withdrawn batch blocked, no cash.
