# Verification — `mycorrhizal_inoculant / seed_treatment (Biologicals, 2,600¢ / 1,500¢ per acre)`

All rows re-derived from current `src/`. No runtime command, dispatcher probe, test suite or live provider was run.

| Symbol | Location | Live caller / status | Class |
|---|---|---|---|
| `AMENDMENT_PROFILES` | soil-amendments.ts:25-62 | applySoilAmendment, factors, crop-nutrients | source-verified |
| `applySoilAmendment` | soil-amendments.ts:142-240 | apply_soil_amendment handler | source-verified |
| `amendmentUptakeFactor` / `amendmentWaterFactor` | soil-amendments.ts:342-369 | agronomy.ts:1271,1506 | source-verified |
| `amendmentNitrogenCreditPerTick` | crop-nutrients.ts:38-52 | agronomy.ts:917 | source-verified |
| `amendmentAlerts` | soil-amendments.ts:251-294 | observe-views.ts:269 | source-verified |
| `recordPrepaidAmendment` | soil-amendments.ts:303-339 | crop-completion.ts:1139 | source-verified |
| `TOOL_REGISTRY` / `availableToolsForState` | registry.ts:578,714 | dispatcher | source-verified |
| `assertStateInvariants` | state/invariants.ts:104 | tick.ts / effects.ts | source-verified |
| `recordPrepaidAmendment` | soil-amendments.ts:303-339 | crop-completion.ts:1139 | source-verified |

**Non-claims.** No fixed-seed 365-day dispatcher success claimed; no entity-attributable profit claimed; no inventory-consumption path claimed. Failed/intermittent file reads were retried; no absent-symbol claim rests on a failed read.
