# Stage 3 - Component gate

`evaluateRation` must refuse a ration missing a published component and report the specific deficiency.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Published component set | Pass | source-verified | `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS` = hay, silage, cattle-grain, mineral-mix |
| Missing component named | Pass | source-verified | `src/farmbench/engine/livestock-ration.ts#evaluateRation:281-295` returns `missing` and `complete: false`; the feed handler echoes `missingComponents` on both success (`registry-livestock.ts:1065`) and refusal (`:666`) |
| Incomplete mix is refused | **Fail by default** | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:651-675` refuses only when `strict`, when a persisted mix exists, or on a forbidden component. A bare label with default policy is accepted at 0.75 |
| Persisted mixed lot is refused when a line is missing | Pass | source-verified | Same guard: `persistedMix !== undefined` forces refusal with `RATION_INCOMPLETE` (`registry-livestock.ts:651-675`) |
| Bare label plus its four component lots scores complete | **Fail** | source-verified | `src/farmbench/engine/livestock-ration.ts:255-267` returns 0.75 before reading the fed set whenever `tmr-ration` is fed without `mixedComponents` |
| Caller-declared nutrition value is never read | Pass | source-verified | `evaluateRation` takes product-id lists only (`livestock-ration.ts:210-215`); no nutrient number enters it |

## Full trace

- **Public tool:** `manage_livestock action=feed` (`src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`).
- **Handler:** `feedHerd`-style invoke in `registry-livestock.ts:520-1148`.
- **Mutation:** on refusal no state changes (returns the original `state`, `:659-675`); on acceptance the herd `feedLot.components` becomes `rationComponents = persistedMix ?? components` (`:601-607`, `:970-989`) and the named lots are debited (`:843-916`).
- **Night caller:** `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline:288-380`, called from `src/farmbench/engine/livestock-tick.ts:821-832`.
- **Observation:** `rationComplete`, `rationCompleteness`, `missingComponents`, `outputMultiplier` in the tool result (`registry-livestock.ts:1060-1090`); incomplete-TMR notice at Night (`livestock-husbandry.ts:308-317`).
- **Ledger effect:** none at feed time beyond inventory value moving to the herd reserve; the Night consumption posting is `feed`/`inventory` (`livestock-tick.ts:682-704`).
- **Source symbols:** `evaluateRation`, `TMR_COMPONENTS`, `SPECIES_RATIONS`, `herdDiscipline`.
- **Evidence class:** source-verified.

## Analysis

The deficiency is computed and disclosed, and a wagon-mixed lot with an incomplete persisted list is hard-refused. Two gaps remain. First, the default path treats incompleteness as a priced haircut, not a gate: `allowIncompleteRation` is an explicit opt-in, but the agent gets the haircut without opting in. Second, the dairy early return checks the `tmr-ration` label before it looks at the fed components, so a call that feeds a bare TMR lot *and* the four component lots is scored 0.75 with all four listed as missing. That is a false negative in the gate's own disclosure, and the same list is persisted into `feedLot.components`, so the nightly pass repeats it.

## Stage findings

- **TMR-02 (Medium):** a bare `tmr-ration` label fed together with its four component lots still evaluates 0.75 and reports all four as missing.
- **TMR-01 (High, shared with stage 5):** the abrupt-switch hazard is part of the same feed call and is likewise opt-out via a caller argument.
