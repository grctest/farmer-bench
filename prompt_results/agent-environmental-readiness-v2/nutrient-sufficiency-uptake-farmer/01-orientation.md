# Stage 1 — Pool and pH orientation

Does the agent see N/P/K pools and pH *before* deciding on fertilizer or lime?

## What is supposed to happen

Design intent (`lat.md/crops.md` → "Soil"; `lat.md/precision-agronomy.md` →
"Soil testing") is that field status publishes soil N/P/K, pH, organic matter
and water, and that a paid soil test refines those reads after a turnaround.
The agent should be able to read the limiting nutrient and pH before spending.

## What the code does

- `get_field_status` is served by `src/farmbench/tools/registry/observability.ts#getFieldStatus`.
  The nutrient lens is built in `src/farmbench/tools/registry/observability.ts`
  around line 2525 (`sufficiencyBand`) and line 2567, which calls
  `nutrientUptakeProfile` from `src/farmbench/engine/nutrient-demand.ts#nutrientUptakeProfile`.
- `nutrientUptakeProfile` returns per-nutrient rows (`uptakeFraction`,
  `potentialUptakeKgHa`, `actualUptakeKgHa`, `betaPeakRelativeThermalTime`), the
  Liebig `limitingNutrient`, `nutrientQuality` and `phQuality`. It returns
  `null` when there is no uptake shape or no positive GDD target.
- pH quality is `src/farmbench/engine/soil.ts#phQualityFactor`, also published in
  the field status.
- Soil-test records come through `src/farmbench/engine/soil-test.ts` and are
  gated by `soilTestResultAvailable`; the nitrate credit is applied by
  `settleSoilTestNitrateCredits` on the night path (`lat.md/precision-agronomy.md`
  → "Soil testing").

## What works

- The agent-facing profile is derived from the *same* helpers as settlement
  (`nutrientSufficiency`, `phQualityFactor`, `betaUptakePeak`), so the read and
  the priced path cannot disagree on units.
- The limiting-nutrient band distinguishes `pH limited` from `deficient`
  (`sufficiencyBand`, observability.ts:2525-2528), which is the decision the
  agent actually needs.

## Gaps for an AI agent

- The profile is a **read model only** (`observability.ts:2567`); it is not the
  authoritative number used at settlement. The agent sees an estimate computed
  from current pools, while settlement uses the per-tick `nutrientQuality`
  product accumulated over the season. They share helpers but not the
  accumulated history, so the read can look healthier than the stand's realized
  quality (see `findings-and-fixes.md` N-07).
- No tool returns the *stage-relative* beta peak as an actionable "apply before
  GDD X" deadline; the agent must interpolate `betaPeakRelativeThermalTime`
  itself against `gddTarget`.

## Fix direction

- Publish the accumulated `cumulativeQuality` nutrient channel alongside the
  instantaneous profile so the read matches settlement.
- Add an explicit next-uptake-window field (GDD until beta peak) to the field
  status payload.
