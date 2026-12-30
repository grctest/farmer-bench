# 8. Interaction with fields, herds, machines and staff

## Scope

Verify the advice path reaches real herd and feed state — a `treat` or
`change_plan` suggestion must lead to an actual ration/feed action that changes
FCR or mineral balance, `investigate` to a feed test — and only those actions
change state. Check `assessCopperRisk` gates any copper-supplement advice
against a real safety threshold, and the nutritionist stays distinct from vet
and agronomist.

## Evidence matrix

| Check | Tool / schema | Handler | Mutation | Tick caller | Persistence / invariant | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Advice → herd ration | `manage_consultation action=apply_advice` | `applyNutritionistAdvice` | feed-lot components, rationId, feedReserveKg, minerals stamp | next `advanceHerdForTick` reads `feedLot.components` | `assertStateInvariants` (test-covered) | status `adviceApplied` | `applyNutritionistAdvice` | source-verified |
| Ration → production | herd tick | `herdDiscipline` (`evaluateRation`) | gain/yield multiplier | `advanceHerdForTick` | herd state | `get_herd_status`/alerts | `livestock-husbandry.ts#herdDiscipline` | source-verified |
| Feed reserve → sufficiency | herd tick | `herdSufficiency` | output scaling | `advanceHerdForTick` | `feedReserveKg` | herd observation | `livestock-tick-helpers.ts#herdSufficiency` | source-verified |
| `investigate` → feed test | enabling hint | `consultEnablingTool` | none | — | — | `manage_livestock action=feed` | `consultEnablingTool` | source-verified |
| Copper risk model | `assessCopperRisk` | `applyNutritionistAdvice` + `assess_copper_risk` read | `COPPER_RISK` refusal (unreachable, NUTR-04) | — | — | `enablingTool: assess_copper_risk` | `livestock-nutrition.ts#assessCopperRisk` | source-verified |
| Hazard gate | `assessFeedHazard` | `applyNutritionistAdvice` | refusal on mycotoxin/copper/cross-use | — | — | `enablingTool: manage_feed_safety` | `livestock-ration.ts#assessFeedHazard` | source-verified |
| Species speciality | `SPECIALIST_TOPICS` | `requestConsultation` | rejects health/crop | — | — | `VALIDATION_ERROR` | `SPECIALIST_TOPICS` | source-verified |
| Target herd selection | — | `applyNutritionistAdvice` | `dairy_cow` or `livestock[0]` (NUTR-03) | — | — | — | `applyNutritionistAdvice` | source-verified |
| Mineral supply | `applyMineralTick` | reads `herd.minerals.inventoryKg` | advice does not add supply (NUTR-02) | `advanceHerdForTick` | mineral flags | `MINERAL_BALANCED` notice | `livestock-nutrition.ts#applyMineralTick` | source-verified |

## Trace

- **Effective path (design):** `applyNutritionistAdvice` selects the herd's
  ration-card components from kg feed inventory, requires
  `evaluateRation(...).complete`, checks `assessFeedHazard`, writes
  `herd.feedLot.components` + `rationId` and adds the drawn kg to
  `feedReserveKg`/`feedReserveValueCents`, then marks
  `record.adviceApplied = true`. On the next livestock tick,
  `herdDiscipline` calls `evaluateRation(herd.speciesId, feedLot.components,
  daysSinceBirth)` and applies `gainMultiplier`/`yieldMultiplier` (dairy also
  scales milk yield and pays a health penalty for an incomplete TMR). This is
  the real FCR/production link.
- **Broiler/cattle phase:** `herdDiscipline` reads `feedLot.components` for
  broiler phase (`broilerPhaseForAge`) and `feedLot.phase` for cattle.
  `applyNutritionistAdvice` sets `components` but never sets `phase`, so a
  nutritionist cannot change the cattle phase label (limitations of the
  existing feed seam, not new corruption).
- **`investigate`:** `consultEnablingTool` routes it to
  `manage_livestock action=feed`; `apply_advice` on an `investigate` reply is a
  no-op (and can return misleading inventory errors — NUTR-07).
- **Copper:** `applyNutritionistAdvice` calls `assessCopperRisk` only for
  `mineral-mix`/`sheep-mineral` lots; the branch cannot fire because sheep are
  the only sensitive species and the sheep ration card forbids `mineral-mix`;
  the dry-run `assess_copper_risk` tool exists separately (`assessCopperPoisoning`).
- **Distinctness:** nutritionist only accepts `nutrition`; vet only `health`;
  agronomist only `crop`. The handler enforces this before charging.
- **Staff/machines:** the nutritionist path neither requires nor consumes
  machines/staff; `apply_advice` has no phase-hour or work-order gate, unlike
  `manage_livestock action=feed` chores. It does not create a work order.

## Caveats

- **NUTR-01** means the `treat`/`change_plan` → ration change is unreachable in
  a real sequence.
- **NUTR-02** means the mineral part of the advice does not reach the mineral
  cover/flag tick.
- **NUTR-03** means the target herd is implicit.

## Stage outcome

**Effective: partial (source-verified).** The production link (ration →
`herdDiscipline`) is real and would work once the action is reachable; the
mineral link and copper gate are partial, and the target herd is implicit.
