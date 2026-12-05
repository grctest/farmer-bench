# 13 Stage 5 — Welfare, housing, disposal
Source-only; seed 1 frame, 365 d, runtime not re-probed.

| Tool/action | Registration | Handler/engine | Night caller | Persisted | Observation | Ledger/NAV | Symbol | Verdict |
|---|---|---|---|---|---|---|---|---|
| `get_welfare_report` | animal-care.ts:803 | herdWelfare computation | welfarePremiumMultiplier feeds processor/sale pricing (livestock-processing.ts:1014) | welfare score derived from persisted herd/housing | report tool | price multiplier at sale (not a label premium) | `welfareBand` livestock-welfare.ts; `WELFARE_MINIMUM_STANDARD` (prompt-new, in processing gate :910 compare) | pass |
| housing/pasture, confinement | housing tools | `checkHousingCapacity` housing.ts; `overstockingConditionPenalty` housing-grazing.ts (swine 0.4 :45) | livestock tick | housingId, stocking | herd status | condition → grade at sale | pass |
| heat/stocking | feed/water/microclimate actions | `heatIntakeFactor` livestock-ration.ts; microclimate husbandry handler | tick | condition/health | status | via grade | pass (existence+consumers grep-verified) |
| mortality | — | livestock tick deaths | `runTick` livestock slot | head | notices/status | disposal charge below | `advanceHerdDisease`, tick | pass |
| disposal compounding | `manage_livestock action=remediate_pen` enum :3288 | `remediatePenLivestock` registry-livestock.ts:3257 area, fee `PEN_REMEDIATION_FEE_CENTS`, returns bedding % + enablingTool | — | pen state reset | result data | fee posted | `disposalCompoundCharge` livestock-husbandry.ts; `DISPOSAL_COMPOUND_DEADLINE_DAYS` (prompt-new symbol) | pass |
| `manage_predation` register/install/dispose/hygiene/risk/status | predation registry lat tool-catalog:21 | predation handlers | tick fox/strike effects for swine (livestock-tick.ts:1642 swine night branch) | predator state | status tool | install cost | `manage_predation` | pass (source; per-action lines not read — Not verifiable beyond registration+tick branch) |

Key anti-forge property (source-verified): processor acceptance requires `welfareScore >= DELIVERY_WELFARE_FLOOR` and grades derive from persisted weight/condition/health — `processorDeliveryAcceptance` livestock-processing.ts:964-1024, `swineCarcassGrade` :357-390. No caller welfare label is read. Mortality disposal compounding has a named deadline constant and a paid remediation recovery tool, so the loop is recoverable in source.
