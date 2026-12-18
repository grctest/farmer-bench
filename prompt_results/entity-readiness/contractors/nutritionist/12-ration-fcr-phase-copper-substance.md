# Stage 12 - Ration, FCR, phase-feed and copper-safety substance

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Is the advice domain real? Do FCR and phase-feed changes move persisted production?
Does mineral balancing reach feed composition? Is copper safety checked through
`assessCopperRisk`? Are 0.82/0.10 applied to this substance rather than a generic string?

## Evidence matrix

| Claim | Evidence | Result | Class |
|---|---|---|---|
| FCR/production path | Calibrated species FCR (`src/farmbench/engine/calibrated-livestock.ts:273-287`) and gain from feed (`src/farmbench/engine/livestock-tick.ts:552`); ration completeness multiplier applied to gain/yield (`livestock-husbandry.ts:278-371`) | Real | source-verified |
| Advice sets a productive ration | Apply writes components and reserve that the multiplier and sufficiency read (`consultation.ts:1015-1045`) | Real but incomplete (NUT-H2) | source-verified |
| Phase feeds | Apply never sets `feedLot.phase` and never names a phase; the phase discipline only penalizes a wrong/absent phase (`livestock-husbandry.ts:316-354`) | Gap | source-verified |
| Mineral balancing | Apply clears flags but bypasses `supplementMinerals`/`mineralBalancingDose` (`consultation.ts:1037-1042` vs `src/farmbench/engine/livestock-nutrition.ts:238-333`) | Gap (NUT-M1) | source-verified |
| Copper safety | `assessCopperRisk` -> `assessCopperPoisoning` with normalized species (`livestock-nutrition.ts:125-142`, `558-635`, `675-699`); apply gates each mineral lot (`consultation.ts:928-954`) | Real, 1 kg only (NUT-L6) | source-verified |
| Accuracy/bias on substance | The suggestion index and confidence are drawn generically from `consult.reliability`; the ration/copper outcome is not conditioned on the draw beyond `treat`/`change_plan` (`:614-641`, `891-894`) | Partial | source-verified |
| Advice substance | The reply is a five-value enum plus a number; it carries no ration, phase or copper content. The substance lives in `applyNutritionistAdvice`'s lot selection, not in the reply | Partial | source-verified |

## Full trace

1. The reply's only substantive fields are `suggestion` and `confidence`. There is no
   ration text, no phase, no mineral list, no copper guidance in the reply.
2. `apply_advice` turns `treat`/`change_plan` (confidence >= 0.6) into a fixed procedure:
   pick a herd, pick lots, copper check, transfer kg/value, write components.
3. The production effect is real because the herd discipline evaluates the components:
   for dairy the best case is 3/4 components (0.75), and a switch is stamped as abrupt
   (0.6 health/day for 7 days).
4. Phase-feed substance is absent: a broiler herd is not moved to its phase SKU and a
   cattle herd's phase is untouched.
5. Mineral substance is partial: the flags are cleared, but the mineral reserve is not
   filled, so the physical cause remains.
6. Copper is the one fully grounded part: the same curve is used by the read tool, the
   observation alert and the apply gate - though the gate assesses 1 kg, not the take.

## Findings

- **NUT-H2** (High): incomplete dairy ration, no phase, bypassed feed gates.
- **NUT-M1** (Medium): mineral flags without mineral supply.
- **NUT-L6** (Low): copper check quantity mismatch.

## Stage result

**Partial.** Ration/FCR and copper are real engine variables, but the advice payload is
generic, phase feeds are never addressed, and mineral balancing is cosmetic.
