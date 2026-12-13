# Stage 3 - Pricing and settlement math

Verdict: **Partial** (source-verified). Premium and indemnity are integer cents from persisted policy terms, but the indemnity yield divides by a denominator that sums harvest-log acres and current stands, and the indemnity price is a static catalog number.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Liability = APH x coverage x price x acres | `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` | source-verified | Pass |
| Premium = rate x liability or catalog per-acre | `#rmaInsurancePremiumCents` / `#rmaProducerPremiumCentsPerAcre` | source-verified | Pass |
| Subsidy split | `#insuranceSubsidyCents(gross, subsidyPct)`; only the farmer share posts | source-verified | Pass |
| Indemnity = shortfall x price x acres | `#indemnityCents(guaranteedYield, actualYield, price, acres)` | source-verified | Pass |
| Actual yield from persisted harvest | `#indemnityCentsFromPolicy`: `plantedAcres = sum(harvestLog.acres) + sum(current stand acres)`; `actual = harvestedBu / plantedAcres` | source-verified | Pass (source) |
| Acres counted once | same: a field can contribute both a harvest-log entry and its standing acres, and every log entry for the crop adds acres | source-verified | **Fail** |
| Price from run market | `priceCentsPerBu = policy.harvestPriceCentsPerBu ?? catalog RMA price ?? projectedPriceCents` - a stamped catalog value, not the live market | source-verified | **Fail** |
| Bounded inputs | `indemnityCents` floors the shortfall at 0 and rounds once | source-verified | Pass |
| Settlement consumes persisted truth | `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` reads `harvestLog`, fields and policy | source-verified | Pass |

## Trace

`policy` + `harvestLog` + `fields` -> `indemnityCentsFromPolicy` -> `indemnityCents` -> `insuranceSettlementNight` ledger posting (`other_income`/cash) -> `settledYear`/`settledCents` stamp.

## Findings

- `CI-1` (Medium): yield denominator can double-count acres, inflating indemnity.
- `CI-2` (Low): indemnity price is a static catalog value.
