# Stage 8 - Interaction with fields, herds, machines and staff

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Does the advice path reach real herd and feed state? Does `treat`/`change_plan` lead to an
actual ration/feed action that changes FCR or mineral balance, and `investigate` to a feed
test? Does `assessCopperRisk` gate copper advice? Is the nutritionist distinct from the
vet and agronomist?

## Evidence matrix

| Claim | Source symbol | Finding | Class |
|---|---|---|---|
| Ration components change production | `applyNutritionistAdvice` writes `feedLot.components/rationId` (`consultation.ts:1015-1045`); `herdDiscipline` scores them through `evaluateRation` into gain/yield multipliers (`src/farmbench/engine/livestock-husbandry.ts:278-371`) | Real | source-verified |
| Feed head changes reserve/sufficiency | The same write raises `feedReserveKg`/`feedReserveValueCents` (`:1019-1035`); sufficiency uses the reserve (`src/farmbench/engine/livestock-tick-helpers.ts:335-353`) | Real | source-verified |
| Mineral balance | Apply sets `lastSupplemented` and clears flags but does not add `minerals.inventoryKg` (NUT-M1) | Partial | source-verified |
| `investigate` -> feed test | Apply marks the reply applied with no feed test (`:962-976`) | Dead end | source-verified |
| Copper safety | Apply calls `assessCopperRisk` for each mineral lot (`:928-954`); the read tool `assess_copper_risk` uses `assessCopperPoisoning` from state (`src/farmbench/tools/registry/w3-read-tools.ts:542-598`); observation raises copper alerts (`src/farmbench/engine/observe-alerts.ts:3187-3204`) | Real, but 1 kg only (NUT-L6) | source-verified |
| Distinct from vet | Vet owns `health` topic and `COUNTERPARTY.vet`; vet fee is standing-priced (`consultation.ts:37-44`, `463-474`) | Distinct | source-verified |
| Distinct from agronomist | Agronomist owns `crop`; the conflict-to-second-opinion override is crop-only (`:694-700`) | Distinct | source-verified |
| Correct herd targeted | Apply takes `dairy_cow` first else `livestock[0]` (`:895-897`); no herd argument | Arbitrary | source-verified |

## Full trace

1. `apply_advice` requires a resolved nutritionist nutrition reply and refuses repeats
   and un-cleared conflicts.
2. It chooses the herd itself, selects up to three feed lots, copper-checks the mineral
   lot, then takes 1-8 kg per lot into the herd reserve and writes the ration components.
3. The Night husbandry pass then evaluates the components and applies the resulting
   multiplier to gain/yield (and a dairy health penalty if incomplete). So the action is
   consequential - it just cannot reach a complete dairy ration and skips the feed tool's
   gates (NUT-H2).
4. `investigate` never reaches a feed test; it is consumed as a no-op (NUT-M5).
5. Copper guidance is real: the apply gate, the dry-run read and the observation alert all
   use the same species/product/dose curve, with the sheep-only sensitivity authority
   (`src/farmbench/engine/livestock-nutrition.ts:125-142`, `675-699`).

## Findings

- **NUT-H2** (High): incomplete, ungated ration; arbitrary herd/lots.
- **NUT-M5** (Medium): `investigate` has no feed-test consequence.
- **NUT-M1** (Medium): mineral flags without mineral supply.
- **NUT-L6** (Low): the copper check uses 1 kg while the take can be 8 kg.

## Stage result

**Partial.** The ration action reaches real herd/feed state and copper is genuinely gated;
the herd/target selection and ration quality are not governed, and `investigate` is inert.
