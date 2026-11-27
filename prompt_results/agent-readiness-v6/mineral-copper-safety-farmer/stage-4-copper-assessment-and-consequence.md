# Stage 4 — Copper assessment and consequence (partially functional)

Sheep × cattle-mineral dosing books toxicity, health/head loss and vet cost with a 100-head attribution cap; the read-side assessment is provisional and does not share a result object with the commit path.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `assess_copper_risk` (`w3-read-tools.ts:543`), `assessCopperRisk` (`livestock-nutrition.ts:615`) |
| Reachable | Pass | source-verified | read tool; commit via `manage_livestock action=minerals` |
| Executed | Pass | source-verified | `assessCopperPoisoning` (:503) and `applyCopperPoisoning` (:681); commit path calls them at `registry-livestock-followups.ts:667-690` |
| Effective | Pass | source-verified | `COPPER_POISONING_MORTALITY_SHARE=0.2`, `INFECTED_SHARE=0.5`, `VET_BASE=5000`, `VET_PER_HEAD=750` cents; 28-day withdrawal; health/head/value debits |
| Observable | Pass | source-verified | `outcome`, `warning`, per-head/capped/deaths counts returned |
| Settled | Pass | source-verified | veterinary cash posting in dosing handler |
| Repeatable | Pass | source-verified | seeded |

## Trace

`assessCopperRisk` wraps `assessCopperPoisoning` and returns `provisional:true` plus a `recommendedProductId` for `sheep × mineral-mix`. The commit path calls `assessCopperPoisoning` again with the same inputs rather than consuming the read result, so the two are independent evaluations (currently identical inputs). `COPPER_DOSING_PER_HEAD_CAP=100`; a flock above the cap uses a group-level treatment and reports capped status.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Provisional advisory helper | source-verified | `livestock-nutrition.ts#assessCopperRisk` :615-635 |
| Commit path separate | source-verified | `registry-livestock-followups.ts:667-690` |

Finding: MN-02. No runtime probe.
