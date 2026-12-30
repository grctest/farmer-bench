# Prompt: The nutrient-sufficiency uptake farmer

End-to-end agentic-readiness audit for `prompts/environmental-prompts/09-nutrient-sufficiency-uptake-farmer.md`, re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree with fixed-seed engine and dispatcher probes (`--seed 1`).

## Verdict

**End-to-end ready on the audited physiology loop (all findings implemented).** All fourteen findings from the 2026-12-28 audit are implemented at the root cause: `applyNutrientFlux` clamps split pools so depletion no longer crashes uptake (F01); zoned fertilisation syncs the area-weighted N/P/K/pH delta into `field.soil`, draws zone pools for zone nutrient sufficiency, acidifies zoned N, and publishes per-zone soil in the read tools (F02/F05); the grid path drops its un-debited OM mineralisation and runs beta-shaped per-GDD demand (F03/F10), harvest applies only the grid's residual zone signal rather than double-counting `qDay` (F04); fertilise orders auto-bind a tractor + spreader, queued orders can be bound by `activate_work_order`, and the true queue reason/enabling tool is reported (F06); pre-plant sufficiency uses soil pools rather than reporting "adequate" (F07); effective nutrients and retention factors are surfaced (F08); `PARTIAL_FILL` reports its shortfall (F09); `get_field_status`/`get_zone_detail` publish sufficiency, pH quality and zone soil (F02/F11); the duplicate cell uptake delegates to the scalar path (F12); `rateLbPerAcre` is accepted (F13); and harvest export/returned nutrients are recorded (F14). See the implementation status table in [findings-and-fixes.md](findings-and-fixes.md) and the targeted verification in [verification.md](verification.md).

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Cited source symbols | 6/6 present and called on a live path | source-verified |
| Seed-1 day-1 orientation | pools N 95 / P 38 / K 200 / pH 6.5 shown in `get_field_status`; `zoneSoils` exist in state but are not surfaced; no sufficiency band or pH quality | runtime-probed |
| `get_nutrient_status` pre-plant | N=10, P=1, K=2, pH=4.8 with `cropId:corn` reads all three **adequate**; `profile` is null | runtime-probed |
| Product→nutrient | 100 lb/ac N over 40 ac = 112.09 kg/ha × 0.67 split factor = 75.10 kg/ha; `zoneSoils` N 95 → 170.10; `field.soil` N unchanged | runtime-probed |
| Beta uptake & sufficiency | corn N peak 0.625 of thermal time; CDF 0.044 / 0.330 / 0.791 at 25 / 50 / 75 %; full-season yield 150.4 (N 10) → 175.6 (N 95) → 192.2 (N 250) bu/ac | runtime-probed (engine seam) |
| pH limit | pH 5.0/8.0 → yield 163.5 vs 175.6 (−6.9 %); `nutrientSufficiencyBand` pH-limited branch unreachable because `phQualityFactor` floors at 0.7 | runtime-probed |
| Depletion crash | after pool → 0, `ammoniumNitrogenKgHa = −6.39e-14`; the next `applyCropNutrientUptake` throws `RangeError` | runtime-probed (engine seam) |
| Harvest export | corn 200 bu/ac exports N 201.75 / P 39.13 / K 55.83 kg/ha, capped by the available pool | source-verified |
| Full-season profit | N 10 → 95 kg/ha returns ≈ +$2,969 net over 40 ac; 95 → 250 returns ≈ +$3,054 revenue vs ≈ $3,043 N cost (break-even before the $12,600 spreader) | engine-probe + arithmetic |

## Report contents

- [verification.md](verification.md) — probes, commands and numeric evidence
- [01-pool-ph-orientation.md](01-pool-ph-orientation.md) — Stage 1: pool and pH orientation
- [02-product-to-nutrient.md](02-product-to-nutrient.md) — Stage 2: product-to-nutrient conversion
- [03-beta-uptake.md](03-beta-uptake.md) — Stage 3: beta-shaped uptake over thermal time
- [04-sufficiency-ph-limits.md](04-sufficiency-ph-limits.md) — Stage 4: sufficiency and pH limits on growth
- [05-harvest-export-profit.md](05-harvest-export-profit.md) — Stage 5: harvest export and profit
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol-level fixes

## Method

- Evidence classes: `source-verified` (current source read), `runtime-probed` (fixed-seed dispatcher or engine call), `unverified` (not run).
- Dispatcher probes used `createRun({ seed: '1' })`, `createSession` and `invokeTool` from `src/farmbench/engine/facade.ts` and `src/farmbench/runner/dispatcher.ts`; no live model provider was invoked.
- Full-season GDD stepping used the engine seams (`applyCropNutrientUptake`, `phQualityFactor`, `dailyQualityProduct`) because a full 1,460-tick dispatcher year is too slow for the audit budget; the same inputs are used by `createAgronomySystem`.
- The original 2026-12-28 audit modified no source, test, catalog, config or `lat.md/` file; the subsequent implementation pass (2026-12-30) did modify the files listed in the implementation status table in [findings-and-fixes.md](findings-and-fixes.md).

## Remediation status versus the matching audit

Resolved in the current tree:

- Uptake is no longer hidden: `nutrientUptakeProfile` is published by `get_nutrient_status.sufficiency.profile` and by `get_observation`'s `nutrientAdvice.sufficiency` (phQuality included).
- `nutrientSufficiencyBand` exists and names the limiting nutrient; `get_nutrient_status` (order 1.93) is a dedicated field read.
- `nitrogenRetentionForApplication` and `nitrateLeachingKgHa` exist and are wired.

Implemented in the 2026-12-30 remediation (all open findings from this report; see the status table in [findings-and-fixes.md](findings-and-fixes.md)):

- F01 depletion float residue clamp and regression test.
- F02/F05/F11 zoned fertilisation syncs `field.soil`, draws zone nutrients, acidifies pH, and exposes zone soil/sufficiency reads.
- F03/F04/F10/F12 grid mineralisation, residual quality, beta-shaped cell demand and scalar-delegated cell uptake.
- F06/F08/F09/F13 fertilise binding, queued activation, retention/effective nutrient reporting, `PARTIAL_FILL` shortfall and `rateLbPerAcre` alias.
- F07 pre-plant sufficiency computed from soil pools.
- F14 harvest nutrient export/returned nutrients in harvest result and summary record.
