# 103 Stage 2 — Gain math

Question: do `feedConversionAtWeight` and `dailyGainCeilingKg` drive real liveweight so a poor ration lowers sale weight, not just a notice?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | No dedicated gain tool; gain is driven by feeding via `manage_livestock` (order 81, `livestock.ts:86-95`) + Night tick. Helpers exported from `livestock-growth.ts:180,194` | Pass |
| Reachable | Feeding requires livestock domain (`available: livestock.length>0`, prerequisite `livestock`); `availableToolsForState` (`registry.ts:745-764`) enforces phase+domain | Pass |
| Executed | Night: `advanceHerdForTick` → `finalizeHerdTick` (`livestock-tick.ts:548-562`): `gainKg = min(feedConversionGainKg(feed/head, ratio), cohortGrowthPotentialKg) × discipline.gainMultiplier`, persisted to `avgWeightKg` capped at market 650 | Pass |
| Effective | `cohortGrowthPotentialKg` (`livestock-health.ts:319-332`) = `min(COHORT_DAILY_GAIN_KG, remaining, dailyGainCeilingKg)` — ceiling is live in tick. Poor ration lowers gain via `gainMultiplier` (stage 3) and via feed actually consumed | Pass with drift |
| Observable | `cohortStatus`/`speciesStageReport` publish `feedConversionRatio` from `feedConversionAtWeight` (`livestock-health.ts`, `livestock-growth.ts:340-347`) | Pass |
| Settled/durable | `avgWeightKg` persisted on herd; sale pricing reads herd weight (stage 4); NAV herd bucket reads `valueCents`/weight outcomes | Pass |
| Repeatable | Gain tick runs every Night for every herd in `updateLivestock` caller chain (`livestock.ts:524` passes growthRatio) | Pass (runtime not probed) |

**Drift (F103-02, Low):** the tick's conversion ratio is flat — `SPECIES_LIFECYCLE_BASELINES['beef_feedlot'].feedConversionRatio=6` (`calibrated-livestock.ts:52-57`, selected `livestock-tick.ts:1478-1483`) or curve FCR via `CALIBRATED_GROWTH_RATIO` (`livestock.ts:61-64`). `feedConversionAtWeight` (weight-varying, `growth.ts:194-205`: `6×(0.8+share×0.4)`) is **not** called by the tick; its live callers are readouts/pricing (`registry/animal-care.ts:1295`, `markets.ts:1379`, `registry-livestock-depth.ts:609`, `speciesStageReport`). So the published FCR readout (≈6.2 at 380kg, 7.2 at 650kg) does not price gain. Poor ration still bites through completeness/quantity, so this is drift, not a dead loop.

**Stage verdict: Functional (source-verified), with F103-02 Low. Runtime not re-probed.**
