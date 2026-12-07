# Stage 3 - Ration and nutrition: the copper trap

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Ration card | `SPECIES_RATIONS.sheep = { required: ['hay','sheep-mineral'], substitutes: ['silage'], forbidden: ['mineral-mix'] }` (`src/farmbench/engine/livestock-ration.ts`) | source-verified |
| Forbidden scoring | `#evaluateRation` returns `code: 'FORBIDDEN_COMPONENT'`, `outputMultiplier: 0.5` when cattle mineral-mix is fed to sheep | source-verified |
| Copper dose | `COPPER_MG_PER_KG_CATTLE_MINERAL` and `COPPER_TOXIC_MG_PER_HEAD = 50` (`src/farmbench/engine/livestock-nutrition.ts`) | source-verified |
| Toxicity assessment | `#assessCopperPoisoning` returns severity, health penalty, deaths, infected head, withdrawal days/ticks, vet cost, outcome tag; only sheep x cattle mineral-mix poisons | source-verified |
| Handler/wiring | minerals path in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`; pre-feed alert in `src/farmbench/engine/observe-alerts.ts` (prompt note says SH-02 resolved) | source-verified |
| Withdrawal | 28-day copper withdrawal feeds `withdrawalTicksRemaining` and the sale gate | source-verified (prompt note + health module) |

## Findings

None new. The defining sheep trap is modelled: the ration evaluator flags the forbidden SKU, the dose is computed from the persisted mineral choice, and the consequence (deaths, vet cost, withdrawal) is state-derived rather than caller-declared.
