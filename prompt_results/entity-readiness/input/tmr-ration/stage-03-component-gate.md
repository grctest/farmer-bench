# Stage 3: Component gate

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Required components | `TMR_COMPONENTS = hay, silage, cattle-grain, mineral-mix` | `engine/livestock-ration.ts:98-103` | source-verified |
| Mixer requires all four | missing component → `INSUFFICIENT_INVENTORY` + `missing` | `tools/registry/inputs.ts:662-693` | source-verified |
| Component validity | lot unit `kg`, feed category, spec product ids | `inputs.ts:698-725` | source-verified |
| Evaluate gate | dairy branch computes `missing` and `completeness` | `livestock-ration.ts:255-295` | source-verified |
| Label-only TMR | `tmr-ration` with no mix → 0.75 substitute (`RATION_INCOMPLETE`) | `livestock-ration.ts:258-267` | source-verified |
| Mixed list authority | if mixed list contains `tmr-ration` it returns complete | `livestock-ration.ts:268-279` | source-verified |
| Feed handler call | passes `rationComponents` as `mixedComponents` | `tools/livestock/registry-livestock.ts:594-631` | source-verified |

The mixer refuses a ration missing any published component and names the deficiency. `evaluateRation` reports missing lines and scales the output multiplier.

Gap: the feed handler builds `rationComponents` as `persistedMix ?? components`, and for a bare purchased `tmr-ration` lot `components` is `[lot.productId]` (`registry-livestock.ts:582-600`). Passing `['tmr-ration']` as `mixedComponents` hits the `effective.has('tmr-ration')` early return (`livestock-ration.ts:272-279`) and is reported **complete**, even though no component was recorded. The nightly pass (`livestock-husbandry.ts:291-295`) calls `evaluateRation` without `mixedComponents`, so the same herd is scored 0.75 that night. The immediate gate and the nightly authority disagree.

**Stage 3 verdict: Partially functional.**
