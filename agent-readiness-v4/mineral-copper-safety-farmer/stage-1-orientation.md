# Stage 1 — Orientation (v4)

**Intended behavior (lat.md).** The agent should see deficiency flags, condition drift and copper risk before dosing (`lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/nutrient-herd-detail#Body condition and hazards`).

**Works now.** `get_herd_status` exposes `minerals.inventoryKg`, `deficiencyFlags`, `deficient`, `dailyNeedKg`, plus `conditionScore`/`bcsTrend` and `reserves` (`src/farmbench/tools/registry/foundation.ts#herdStatus:173-230`; seed-1 probe). `get_welfare_report` and exported schemas are provider-visible. `assessCopperPoisoning` exists as a pure engine function (`src/farmbench/engine/livestock-nutrition.ts:463`).

**Broken / missing.** `buildObservation` has no mineral, deficiency or copper field and no matching alert (MC-04), so the default orientation still hides the persona's core signals. There is no callable pre-dose risk tool (MC-03); the pure function is invoked only after the lot is consumed.

**Exact fixes.** Add mineral/withdrawal fields to `Observation.herds[]` with mineral and copper-risk alerts; expose a read-only `assess_copper_risk` tool.
