# Findings and fixes — nutrient-sufficiency uptake farmer (current re-run)

Re-audit of every prior finding against current `src/`, `lat.md/` and the committed reference artifact. Evidence labels: **[S] source-verified** (direct file/symbol read), **[R] runtime-probed** (Node 26 `--experimental-strip-types`), **[A] committed-artifact** (`docs/reference/scripted-year-baseline.json`). No live provider; no source, `lat.md/`, golden or reference files modified.

## Verdict

Nutrient-physics mechanics are live and observable; four gaps remain, none Critical. The uptake profile is now published (previously reported gap resolved).

## Severity-ranked findings

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| N-01 | Medium-High | Wet-spring retention stored but not passed to conversion | OPEN | [S] |
| N-03 | Medium-High | Profit lens is starting-pool sensitivity, not physiology | OPEN | [A][S] |
| N-02 | Medium | OM mineralization credited without pool debit | OPEN | [S] |
| N-04 | Low | Sufficiency strings reuse P/K runoff thresholds | OPEN | [S] |

### N-01 — Wet-spring retention dropped at completion
`src/farmbench/tools/registry-work-orders.ts:1295-1297` persists `effectData.nitrogenRetentionFactor`, but `src/farmbench/engine/crop-operations.ts:261-265` calls `fertilizerNutrientApplication` with three arguments, so `src/farmbench/engine/fertilizer.ts:36` defaults retention to 1. Split-N/incorporation efficacy (`:248-260`) is separate and does not cover this. **[S]**
**Fix:** pass `effectData.nitrogenRetentionFactor` as the 4th argument; band-test wet-vs-dry fall N.

### N-03 — Counterfactual prices pool sensitivity, not uptake physiology
`docs/reference/scripted-year-baseline.json`: lens seed 3, delta 142479, `pass:true`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:740-746` uses `soilLens('soil.N/P/K', FERTILE, DEPLETED, ...)` — identical delta to other soil lenses. Seeds 1/2/3 all `profitable:false`. **[A][S]**
**Fix:** dedicated stage-timed-driver counterfactual and a profitable seed.

### N-02 — Mineralized N is a free credit
`src/farmbench/engine/crop-nutrients.ts:245-261` adds `max(0, OM−3)×0.125` to available N but caps the pool debit at `min(uptake, pool)`; the comment acknowledges the credit is not in the pool. **[S]**
**Fix:** post mineralization as an explicit pool flux or remove the credit.

### N-04 — Conflicting sufficiency strings
`src/farmbench/tools/registry/observability.ts:2392-2399` still emits fixed 12/90 kg/ha P/K strings (the runoff cutoffs at `soil.ts:1240-1242`) beside the derived `profile`. **[S]**
**Fix:** derive strings from `profile.nutrientQuality`/`phQuality`.

## Previously reported — now resolved (do not reproduce)

- **Old H-1** (`get_nutrient_status` hides uptake): RESOLVED — `observability.ts:2364-2399` calls `nutrientUptakeProfile` and publishes `profile` with `uptakeFraction`, `betaPeakRelativeThermalTime`, `limitingNutrient`, `nutrientQuality`, `phQuality` (`nutrient-demand.ts:712-762`). [S] [R]
- **Old M-2** (pH only in live product): RESOLVED via `profile.phQuality`; pH 4/8 → 0.7, pH 6 → 1. [R]
- **Old M-3** (no physiology proof at all): RESOLVED at artifact level — a paired counterfactual is published (weakness retained as N-03). [A]

## Confirmed working (not findings)

Product conversion validated and applied (`fertilizer.ts:32-67`, `crop-operations.ts:261-285`, `soil.ts:637`) [S][R]; beta uptake draws staged demand from real pools (`nutrient-demand.ts:407,617`, `crop-nutrients.ts:187-280`, `agronomy.ts` daily tick) [S][R]; Liebig min × pH gates daily quality and `biologicalYield` (`crop-nutrients.ts:303-319`, `yield.ts:28-33`) [S]; harvest export debits pools (`crop-completion.ts`) [S].

## Recommended fix order

N-01 → N-03 → N-02 → N-04.
