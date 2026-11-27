# Stage 6 — Hazards (ration and FCR farmer)

**Stage verdict: Partially functional.** Mold/contaminated feed, mineral correction, copper toxicity and withdrawal are live with production callers; the ingredient-name hazard recognizer is catalog-blind. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=feed` `moldRisk` | arg | `manageLivestock` | `assessFeedHazard` `livestock-ration.ts` | Night health | gate notice | source-verified |
| `minerals`, `set_mineral_deficiencies` | action | follow-up layer | `mineralBalancingDose` `livestock-nutrition.ts:260` called at :129 and `registry-livestock-followups.ts:656` | Night `supplementMinerals` | deficiency status | source-verified |
| `assessCopperPoisoning`, `applyCopperPoisoning` | engine | `livestock-nutrition.ts` | `COPPER_TOXICITY_WITHDRAWAL_DAYS` persisted | — | withdrawal gate | source-verified |
| `feedHazard` ingredient path | engine helper | `livestock-depth.ts:205` | four legacy strings only; catalog SKUs return 'Unknown ingredient' | lot-level path also checks moisture/wetHolding/spoilage | — | source-verified |
| `livestockSaleGate` | engine | `livestock-sale-gate.ts:274` | all-outlet gate | cash/receivable posting | refusal code | source-verified |

## Complete trace

RF-06 is closed: `mineralBalancingDose` now has two production callers, and supplementation persists through Night. Copper poisoning applies a withdrawal period that `livestockSaleGate` enforces on every live-animal and product outlet, so a rejected sale cannot post partial cash or receivables. RF-03 remains: the ingredient-name `feedHazard` table recognizes only `nitrate-rich forage`, `moldy grain`, `whole cottonseed` and `urea`; shipped feed SKUs fall through to `hazardous:false` on that path. The lot-level Night path (`livestock-tick.ts:1070`) has independent moisture/wet-holding/spoilage factors, so this is a narrower catalog-blind gap, not a total absence of hazard enforcement.

## Findings raised in this stage

- **RF-03 (Low):** ingredient-name hazard path is catalog-blind.
