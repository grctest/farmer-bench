# Stage 7 - Avoidance payoff

Compare a compliant harvest and a wet-held harvest under a fixed seed; the
penalty must cost real money.

## Trace (source-derived, not re-probed)

- **PHI-compliant harvest:** grade can be `US No. 1` (0% haircut) if moisture and
  test weight pass (`harvest.ts:275-297`).
- **PHI breach:** forced `sample` (15% haircut) (`crop-completion-harvest.ts:1337`;
  `grade-discounts.ts:21`).
- **Wet-held grain:** `mycotoxinRiskIndex` grows with moisture excess, warmth and
  hours (`drying.ts:943-953`); at index >= 50 the lot is `sample` (`:1063`), a
  further 15% haircut. Above 22% moisture on dry beans, or splits/FM refusal, the
  lot can pay zero (`crop-quality.ts:2286-2310`).
- **Residue failure (animal/finished):** sale rejected plus a 30,000-cent fine
  (`food-safety.ts:178`).

So avoidance has a real expected payoff of at least one grade step (15% of the
quote) and potentially a full refusal plus a fine. The exact seeded-year
difference is not re-probed.

## Evidence matrix

| Scenario | Price effect | Source | Evidence |
|---|---|---|---|
| Clean dry No. 1 | 0% | grade-discounts.ts:29 | source-verified |
| PHI breach | sample -15% | crop-completion-harvest.ts:1337 | source-verified |
| Wet-held suspect | sample -15% | drying.ts:1063 | source-verified |
| Hard refusal | zero payable | market-sale-paths.ts:583-613 | source-verified |
| Residue fail | reject + 30,000c | food-safety.ts:178 | source-verified |
| Seeded-year magnitude | - | - | not re-probed |

## Assessment

The penalty is economically real. The compliant strategy is strictly better on
these variables.
