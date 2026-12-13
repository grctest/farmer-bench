# Stage 12 - Ration, FCR, phase-feed and copper-safety substance

Verdict: **Partially functional** (NUT-01, NUT-02, NUT-03).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Advice domain is real | `applyNutritionistAdvice` changes herd feed reserve, feed-lot components, ration id and mineral stamps | source-verified: `src/farmbench/engine/consultation.ts:906-990` |
| FCR/phase-feed changes move persisted production state | the herd record's `feedLot.rationId`, `components`, `lastRationChange*` and `feedReserveKg` are persisted herd state | source-verified: `consultation.ts:955-990`; `src/farmbench/engine/state/herd-care-state.ts` |
| Mineral balancing reaches feed composition | selected lots include at most one mineral lot and set `minerals.lastSupplemented*` and clear `deficiencyFlags` | source-verified: `consultation.ts:860-864,965-980` |
| Copper advice checked against a real threshold | `assessCopperRisk` returns band/severity/poisoned from the species-product pair; `COPPER_RISK` refuses | source-verified: `consultation.ts:866-890`; `src/farmbench/engine/livestock-nutrition.ts:600-675` |
| Copper check at the actual dose | **no**: assessed at `min(1, lot.quantity)` kg while the ration takes up to `max(1, min(8, round(confidence*8)))` kg per lot | source-verified: `consultation.ts:869-878,914-930` (NUT-03) |
| Advised herd receives it | **no**: the target is the first dairy cow or first herd, not a herd named by the advice or the caller | source-verified: `consultation.ts:831-840` (NUT-01) |
| Species-appropriate feed | **no**: `RATION_FEED_PRODUCT_IDS` mixes dairy, layer, broiler, sheep and forage SKUs, and only mineral lots are species-checked | source-verified: `consultation.ts:724-760,842-864` (NUT-02) |
| 0.82/0.10 applied to this substance | the confidence gating how much is taken comes from the reply's confidence, which is 0.82/briefQuality - 0.10 + noise | source-verified: `consultation.ts:555-565,914` |

## Notes

- The copper gate is live (NUT-05 from the prior run is partly resolved), but its dose basis understates risk exactly where a large mineral draw is possible.
- The ration is value-conserving but not species- or herd-targeted.
