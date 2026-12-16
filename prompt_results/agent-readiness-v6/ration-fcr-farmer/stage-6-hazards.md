# Stage 6 - Hazards (mold, minerals, copper toxicity, withdrawal)

Verdict: **Partially functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock {action:'feed'}` accepts `moldRisk`, `minerals`; `set_mineral_deficiencies` is registered. |
| Reachable | pass | Requires a herd and feed lot. |
| Executed | pass | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` grades mold and cross-species hazards; `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals` applies mineral dosing; `#applyCopperPoisoning` records treatment. |
| Effective | **partial** | `FEED_COMPOSITION_CATALOG` has only `mineral-mix` and `sheep-mineral` (lines 330-349), so copper-risk recognition works only for those SKUs; every other feed falls to the generic mold/abrupt-switch branches. |
| Observable / recoverable | pass | Hazard notices name the feed and the health penalty; copper poisoning records a withdrawal window (`COPPER_TOXICITY_WITHDRAWAL_DAYS`). |
| Settled / durable | pass | Treatment records persist and the sale gate enforces withdrawal at every outlet. |
| Repeatable / economical | pass | Re-feeding after correction is supported. |

## Trace

- Tools: `feed {moldRisk, minerals}`, `set_mineral_deficiencies`.
- Engine: `assessFeedHazard`, `feedHazardFromCatalog`, `FEED_COMPOSITION_CATALOG`, `mineralBalancingDose`, `supplementMinerals`, `assessCopperPoisoning`, `applyCopperPoisoning`, `COPPER_TOXICITY_WITHDRAWAL_DAYS`.
- Night caller: herd health tick (`feedHazardHealthFactor`, `feedHazardTrigger`).
- Persisted state: herd treatment/withdrawal records.
- Observation/alert: feed-hazard notice via `uniqueNoticeId`.
- Ledger/NAV: treatment cost; blocked sales.
- Exact symbols as above.

## Notes

RF-03 (Low) in findings-and-fixes.md: catalog coverage is thin, so hazard detection is product-specific only for mineral SKUs.
