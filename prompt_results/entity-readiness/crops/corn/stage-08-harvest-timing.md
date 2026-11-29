# Stage 8: Harvest timing — right, too early, too late

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_field_status`, harvest work order, drydown forecast. |
| Exported schema | Field id; moisture/gdd from state. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `harvest-moisture.ts#estimateFieldHarvestMoisturePct#moistureCoupledHarvestLossPct`; `drying.ts#drydownMoisture#moistureDiscountCents`; `timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor` (advisory). |
| Engine mutation | Early → high moisture/drying bill/shrink/immature dock; late → shatter/lodging/ear drop/sprout/mycotoxin/frost grade loss. Live loss via `lodgingStressFactor`. |
| Scheduler / Night caller | `runTick` advances drydown and frost risk. |
| Persisted state / invariants | Lot moisture/grade persist at harvest; invariant hub validates. |
| Observation / alert | `get_field_status` publishes moisture and drydown forecast before booking the combine. |
| Ledger / NAV settlement | Harvest-grade effects reach `settledLotPriceCents` at sale. |
| Exact source symbols | `harvest-moisture.ts#estimateFieldHarvestMoisturePct`; `drying.ts#drydownMoisture#moistureDiscountCents`; `timing-curves.ts#lodgingLossFactor` (advisory). |

## Stage-specific reality

The Sep 20–Nov 10 window with 20–28% field moisture, 15–20% ideal market and 13–15% safe storage is applied at settlement. Early harvest incurs moisture discount/drying; late harvest incurs shatter and lodging through live factors. `lodgingLossFactor` is documented advisory-only while live `lodgingStressFactor` is used (CR-03).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Moisture/drydown/discount live | `harvest-moisture.ts`, `drying.ts#drydownMoisture#moistureDiscountCents` | source-verified | full |
| Shatter/lodging effects live | `lodgingStressFactor` / `shatterLossFactor` | source-verified | full |
| `lodgingLossFactor` advisory-only | `timing-curves.ts:694`; `validity/metamorphic.ts:120` | source-verified | partial — CR-03 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **CR-03 (Low)** — Legacy lodging helper advisory-only.

## Stage verdict

Harvest timing consequences are live and observable; one named helper is advisory-only.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.
