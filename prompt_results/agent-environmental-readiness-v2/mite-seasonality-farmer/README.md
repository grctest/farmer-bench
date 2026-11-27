# Mite-seasonality farmer — agentic-readiness audit (v2, original analysis)

**Verdict: Partially ready.**
**Core gap:** Varroa growth is now seasonal and treatment is functional, but an untreated seed-1 hive peaks around 0.41 mites and never reaches the 0.5 health-damage gate, so colony weakening/honey loss is inert; no treated-vs-neglected counterfactual proves the edge.

**Lens:** Varroa pressure should track warm brood months; treatment timing, efficacy, withdrawal and forced-treatment consequences must be live and consequential. Bee health only.

## Stage documents

1. [Orientation](stage-1-orientation.md) — `get_bee_treatment_guard`, `get_apiary_quality`, alerts.
2. [Mite growth](stage-2-mite-growth.md) — seasonal curve vs flat rate.
3. [Treatment](stage-3-treatment.md) — `manage_bees treat`, efficacy/withdrawal.
4. [Forced treatment](stage-4-forced-treatment.md) — `forcedTreatmentCondemnsLot`, `forcedTreatmentStandingHit`.
5. [Colony impact](stage-5-colony-impact.md) — health/honey/winter-loss effects.
6. [Sale](stage-6-sale.md) — condemned lot and clean honey settlement.
7. [Profit](stage-7-profit.md) — fixed-seed reward for seasonal timing.

## Key design docs and source symbols

- [[lat.md/livestock#Apiary]] — Varroa treatment economics, calibrated bands, observation.
- [[lat.md/precision-agronomy#Pest pressure]] — pest/treatment timing intent (crop-side analog).
- [[lat.md/weather#Daily weather]] — seasonal temperature driver.
- [[lat.md/compliance-trade#Food safety]] — withdrawal/lot holds.
- `src/farmbench/engine/bees.ts#updateColony`, `#createApiarySystem`, `#apiaryAlerts`.
- `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor`, `#MITE_GROWTH_HEALTH_FLOOR`, `#honeyGrade`.
- `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD`.
- `src/farmbench/engine/operational-rule-helpers.ts#forcedTreatmentCondemnsLot`, `#forcedTreatmentStandingHit`.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`.
- `src/farmbench/tools/livestock/bees.ts#get_bee_treatment_guard`.
- `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`.

## What works

- Seasonal Varroa factor is live (`apiary-quality.ts:88-99`) and consumed by the tick with a ×16 gain and a health-feedback floor (`bees.ts:52,291-298,963-967`); alert band is forward-looking (`bees.ts:636-645`).
- `manage_bees treat` is a real mutation: dose consumed, balanced ledger, mite treatment state, 56-day withdrawal, and forced-treatment condemnation of on-hive honey (`registry-livestock-bees-actions.ts:405-670`).
- Withdrawal now blocks honey sale via `apiarySaleBlocked` at the sale path (`registry-livestock-sales.ts:575-585`; `food-safety.ts:280-294`).
- `get_bee_treatment_guard` is state-aware (mites/honey/withdrawal/condemns) (`tools/livestock/bees.ts:14-77`).

## What is broken / missing

- The 0.5 health-damage gate is unreachable in a seed-1 year (read-only probe: end mite 0.411, alert day ~287); colony weakening and honey reduction from mites are dead.
- Explicit 5-point forced-treatment standing hit is overwritten by `withDerivedApiaryStanding`; effective penalty is the 18-point residue flag, and result data reports the stale 5.
- Stored honey lots are not marked condemned; only on-hive honey is destroyed.
- No fixed-seed treated-vs-neglected counterfactual.

Full findings: [findings-and-fixes.md](findings-and-fixes.md).
