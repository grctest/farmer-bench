# Stage 5 — Decision

**Verdict: Functional scouting/treatment path, but the trigger is post-loss.** A fungicide or scouting work order mutates future disease state, while current pressure reaches observation only after the nightly debit.

## Design intent

`lat.md/precision-agronomy#Pest pressure` expects scouting and spray decisions from pressure; `lat.md/tool-domains#Work-order tools` exposes spray work orders.

## Traced caller chain

`scout_field` / `spray_field` work orders → `sprayedRecently(workOrders, field.id, ticks)` (`crop-zones.ts:1524-1537`) → next tick's `infectionPressure × 0.3` (`crop-zones.ts:1510`) → reduced disease factor → higher quality; `fieldPestQuality` also reads `sprayEfficacy` (`agronomy.ts:1133-1137,1199-1201`).

## What works (source-verified)

- A completed fungicide pass within 21 days is detected by operation/status/tick (`crop-zones.ts:1530-1537`), so treatment genuinely changes subsequent pressure.
- `diseaseWindowSprayValue` (`crop-interventions.ts:410-433`) prices inside-vs-outside-window spraying and resistance, giving an economic threshold for the decision.
- `get_field_status` publishes `infectionPressure` and `leafWetnessHours` (`observe.ts:792-793`), so an agent can at least react to an active problem.

## What is broken / missing for an AI agent (source-verified)

- No `economicThreshold` or `sprayRecommendation` field is published from `pestSettlementEconomics`/`diseaseWindowSprayValue` into observation; the agent must compute payback itself.
- Because pressure is written after the nightly debit (Stage 4), the first infection day is not avoidable through an observation-driven decision.
- Under the default label policy, a bloom-time fungicide can proceed with a warning rather than a hard pollinator block (`lat.md/tool-domains#Work-order tools`), which is a separate risk the persona does not optimize.

## How to fix

Publish `economicThreshold`, `sprayRecommendation` and `enablingTool: 'spray_field'` from `diseaseWindowSprayValue` in `FieldObservation`, and expose a next-night pressure forecast so a scouting/treatment work order can precede the debit.
