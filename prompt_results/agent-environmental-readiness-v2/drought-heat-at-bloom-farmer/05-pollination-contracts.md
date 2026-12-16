# Stage 5 - Pollination contracts

## What works (source-verified)

- Pollination contracts reserve colonies (`activePollinationContractColonyIds`), require a stand plan for contracted colonies, and settle a booking or delivered fee with once-keys (`pollinationDepositOnceKey`, `pollinationSettlementOnceKey`), with bloom-spray breaches derived from persisted work orders (`contractBloomSpray`).
- Placed hives yield realized service through `canonicalPollinationFactor` at both flowering and harvest gates.
- Contract invariants check settlement arithmetic.

## Gaps for an agent

- Contract efficacy is not heat-scaled (stage 4), so a heat-blasted bloom still settles the same fee as a healthy one unless the crop stand itself fails.
- The agent cannot see per-contract bloom health or expected service before settlement (Low).

## Verdict

**Functional for the mechanics it models**; the heat linkage is missing.
