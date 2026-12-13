# Stage 8 - Interaction with herds, feed and staff

Verdict: **Partially functional** (NUT-01: the advised herd is not the herd that receives the ration; NUT-08: the next-tool mapping is crop-centric).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Advice reaches real herd/feed state | `apply_advice` consumes backed feed lots and writes `feedReserveKg`, `feedReserveValueCents`, `feedLot` and `minerals` on a herd | source-verified: `src/farmbench/engine/consultation.ts:906-990` |
| Herd target comes from the reply | **no**: `apply_advice` accepts no `herdId`; it picks the first dairy cow, else the first herd | source-verified: `consultation.ts:831-840`; `src/farmbench/tools/registry/consultation.ts:50-140` (NUT-01) |
| Feed lots are species-appropriate | **no**: any lot in `RATION_FEED_PRODUCT_IDS` (layer ration, broiler starter, hay, silage, ...) is drawn for any herd; only mineral lots are species-checked | source-verified: `consultation.ts:724-760,842-864` (NUT-02) |
| Copper-safety advice checked | `assessCopperRisk` runs on selected mineral lots and refuses `COPPER_RISK` | source-verified: `consultation.ts:866-890`; `src/farmbench/engine/livestock-nutrition.ts:648-675` |
| Copper check at the consumed dose | **no**: it assesses `min(1, lot.quantity)` kg while the ration can take up to 8 kg of the lot | source-verified: `consultation.ts:869-878,914-930` (NUT-03) |
| only those actions change state | the reply path writes no herd state; only `apply_advice` does | source-verified: `consultation.ts:527-722,776-994` |
| Distinct from vet/agronomist | separate ids, topics and tools; only nutritionist has `apply_advice` | source-verified: `consultation.ts:35-84,158-167` |
| Next tool named by the alert | **no**: `consultEnablingTool` maps nutrition replies to crop tools (`spray_field`, `record_crop_plan`, `scout_field`) and never names `apply_advice` | source-verified: `consultation.ts:1112-1128` (NUT-08) |

## Notes

- The ration write is real and conserves value (inventory value decreases by the same cents added to `feedReserveValueCents`), but it can feed the wrong herd a species-inappropriate lot.
