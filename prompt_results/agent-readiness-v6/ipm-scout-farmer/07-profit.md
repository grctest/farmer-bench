# Stage 7 - Profit

**Verdict: Cost and loss paths are source-supported; persona economics are not verifiable without an authorized run.**

The economic loop is: scouting costs (paid visit only), spray input cost at completion, beneficial purchase, mechanical weed cost, versus avoided pest loss booked through harvest quality and the settled pest value factor, then inventory value, sale cash and NAV. Resistance and label gates bound how often chemistry can be used.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Effective | avoidance | `fieldPestQuality` → harvest quality; `pestSettledValueFactor` applied at harvest (`crop-completion-harvest.ts:1284`) | source-verified |
| Effective | treatment credit | `pestSettlementEconomics` uses the profile's cost/efficacy (`pests.ts:700-740`) | source-verified |
| Effective | scouting cost | `scoutingCostCents` + owner hours (`scouting.ts:34-50`) at `info-economy.ts:719-723` | source-verified |
| Effective | beneficial cost | per-acre purchase (`beneficials.ts:171-205`) | source-verified |
| Effective | weed tool cost | `WEED_TOOL_ECONOMICS` (`application-constraints.ts`) | source-verified (constant) |
| Settled | grade/value/cash | `harvestGrade` (`harvest.ts`), `sellSpotLot` (`markets.ts`) | source-verified (owners) |
| Settled | NAV | `scoreFarmRun` (`scoring.ts`) | source-verified |
| Reconcile | threshold vs calendar vs no-treatment | structurally distinguishable (threshold gate blocks below-threshold sprays), not measured | not re-probed |
| Runtime | seed-42 P&L | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Pest loss reaches settlement, not just a readout | `settledPestProfileId` + `pestSettlementEconomics` (`crop-completion-harvest.ts:1284`) | source-verified |
| Economic threshold is the same authority as the alert | `pestTreatmentDecision` (`pests.ts:963`) reused by alert (`:684`) and advisory (`field-work-advisory.ts:176`) | source-verified |
| Spray cannot be repeated all season without resistance consequences | resistance gate (`field-work-resistance.ts:262-269`) | source-verified |
| Profit for this persona is unestablished | no run | not re-probed |

## Gaps

- Economic result: **not verifiable**. No threshold-discipline season, calendar-spray arm or no-treatment control was run. The stale-threshold (IPM-01) and zone-scope (IPM-02) gaps also mean a measured season would overstate the discipline the gate actually enforces.
- Neither seed 1 profitability nor generic reference profitability would establish this persona's viability.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
