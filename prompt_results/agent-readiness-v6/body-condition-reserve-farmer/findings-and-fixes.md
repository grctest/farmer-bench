# Findings and fixes - body-condition and reserve farmer

Ranked, source-verified against current `src/farmbench`. No runtime probe.

Counts: **Critical 0, High 0, Medium 1, Low 2**.

Prior-review note: BC-01 (no `feed_livestock` registration; alerts name `manage_livestock`/`give_colostrum`/`get_observation`) is confirmed resolved at current source and not re-reported. BC-02 is re-confirmed. BC-03 is **not reproduced**: `src/farmbench/engine/livestock-breeding.ts#cullValueCents` applies a condition factor (`livestock-breeding.ts:108`) and `cull_livestock` passes the persisted herd condition (`src/farmbench/tools/registry/animal-care.ts:1040-1080`).

---

## Medium

### BC-02 - Standard herd status never exposes the worst hunger/thirst tier or affected heads

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/livestock-reserves.ts#herdDetailNutritionStatus` / `#nutritionShareAlerts` (`livestock-reserves.ts:840-891`, no production caller); `src/farmbench/tools/registry/foundation.ts#herdStatus` (`foundation.ts:283-560`); `src/farmbench/tools/livestock/registry-livestock-depth.ts:215-247`.
- Why: the tier rollup (`hungerTierForShare`, `thirstTierForShare`, `rollupCohortNutritionFlags`, `rollupCohortHungerThirst`) exists and is exercised only by the Night notice that counts hungry/thirsty heads (`src/farmbench/engine/livestock.ts:580-610`). The public status and reserves reads publish days remaining and coarse alerts, not the worst tier (`hungry`/`starving`, `thirsty`/`parched`) or the affected-head count, so the agent cannot tell a mild shortfall from an imminent die-off, especially at cohort/individual detail.
- Exact fix: call `herdDetailNutritionStatus` from `herdStatus` (and the reserves action) and publish `worstHunger`, `worstThirst`, `affectedHead`, `hungryHeads`, `thirstyHeads` and the cohort breakdown, with `nutritionShareAlerts` merged into the alert list.
- Positive regression: a herd at 40% water share reports `worstThirst: 'parched'` and the affected head count, with the matching high-severity alert.
- Negative regression: a fully supplied herd reports `ok`/`ok` and zero affected heads.

---

## Low

### L-66-1 - The reserves read trusts a caller `heatedWater` label

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/livestock/registry-livestock-depth.ts:230-236`; contrast `src/farmbench/tools/registry/foundation.ts:368` (`waterHeated` from the installed heater).
- Why: `manage_livestock action=reserves` passes `input['heatedWater'] === true` into `reserveQualityReport`, so an agent can make frozen water look usable by asserting it was heated; the herd status derives the same flag from state. Read-only, but it is a caller-forged value in an advisory read.
- Exact fix: derive heated-water from `herd.waterQuality?.heated` (or the trough-heater state) and echo any caller value as `ignoredArgs`.
- Positive regression: a herd without a heater reports the frozen fraction even when the caller passes `heatedWater: true`.
- Negative regression: a herd with an installed heater reports usable water.

### L-66-2 - Health is double-counted into condition for species without a growth ratio

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` (`:287-320`).
- Why: `baseCondition` is `conditionScoreFromHealth(nextHealthPct)` for such species, and `conditionOffset` is also derived from `(100 - nextHealthPct)`; the persisted score therefore falls twice per health point, over-penalizing mortality and cull value.
- Exact fix: apply the health offset only when the base is weight-derived, or fold health once into the base and drop the offset.
- Positive regression: a 70-health herd without a growth ratio scores the same as `conditionScoreFromHealth(70)`.
- Negative regression: a weight-based species keeps its existing offset behaviour.
