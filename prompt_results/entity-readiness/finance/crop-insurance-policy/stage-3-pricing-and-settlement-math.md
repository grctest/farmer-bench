# Stage 3 — Pricing and settlement math (crop insurance)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Premium from catalog | `rmaProducerPremiumCentsPerAcre(crop, coverage) × insuredAcres` | Pass |
| Subsidy from published table | `INSURANCE_RATES` row for the coverage level; ledger carries only the farmer share via `insuranceSubsidyCents` | Pass |
| Indemnity formula | `#indemnityCents(guaranteedYield, actualYield, priceCents, acres)` = `round(max(0, gap) × price × acres)` | Pass |
| Price from policy/catalog | `indemnityCentsFromPolicy` uses persisted `harvestPriceCentsPerBu` or the RMA profile | Pass |
| Acre basis | Indemnity multiplies by `policy.insuredAcres`, while the fraud test only fires above `plantedAcres × 1.05` | **Gap (CI-A)** |
| Yield basis | `actualBuPerAcre = harvestedBu / plantedAcres`, where `plantedAcres` sums both harvest-log acres and current stand acres | **Gap (CI-B)** |
| Prevented planting | `#settleDuePreventedPlanting` re-reads the persisted claim, blocks if the crop is planted/harvested, and dedupes by policy/event/year | Pass |

Trace: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (day 365).

Findings **CI-A** (Low): up to 5% over-insurance pays indemnity on acres not planted; cap the acre basis at planted acres or tighten the fraud band. **CI-B** (Low): a partially harvested field with a surviving stand can be counted twice, diluting actual yield and inflating the indemnity; count each acre once.
