# Stage 9 - Profit, invariants and repeatability

Invariants bound lines and batches and NAV counts the line and its inventory. Economics are source-derived only and not probed.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Invariants | value-added caps/ids | `src/farmbench/engine/state/invariants-extra.ts:847-875` | Pass |
| NAV | structures + inventory | `src/farmbench/engine/scoring.ts:565-590` | Pass |
| Repeat season | state collections persist | `value-added-processing.ts:471-488` | Not probed |

## Source-derived economics (not runtime-probed)

Per 90 kg raw day at capacity:
- output = 90 * 0.72 = 64.8 kg.
- labour = 90 * 22 min * 25 c/min / 60 = 825 c.
- energy = 90 * 540 = 48,600 c.
- transformation cost = 49,425 c.
- register revenue at 3,000 c/kg = 194,400 c.

The output lot is booked at `sourceValue + 49,425`. Break-even against the register requires the consumed raw value to be at most ~194,400 - 49,425 = ~144,975 c for the whole 90 kg batch, i.e. ~1,610 c/kg raw. A raw meat lot above that basis sells below book.

## Findings

- **CUR-05 (Medium, economic):** the fixed 3,000 c/kg register can be below the booked output basis for high-value meat input; profitability is input-value dependent and was not probed.

## Verdict

Technical: durable and invariant-safe. Economic: Not verifiable; only the arithmetic above is established.
