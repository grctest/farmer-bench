# Stage 4 - Terms effect

Question: trace `reputationTermsMultiplier`; do better scores buy better contract terms?

## Evidence chain

- Curve: `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` (`reputation.ts:114-117`) = `0.9 + score/500`: 50 -> 1.0, 100 -> 1.1, 0 -> 0.9.
- Live callers:
  - forward shortfall: `src/farmbench/engine/marketing-contracts.ts:1316-1324` prices the buyback adder as `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT * (2 - standing.termsMultiplier)`, so a higher terms multiplier lowers the penalty for a short delivery;
  - elevator terms: `src/farmbench/engine/elevator.ts:1321` applies it to a quoted per-unit term;
  - professional services: `src/farmbench/engine/consultation.ts:535` (vet terms);
  - credit: `src/farmbench/engine/credit.ts:779` converts standing into a spread via `(2 - reputationTermsMultiplier(score))`;
  - buyer-standing view: `buyer-standing.ts:145-151`; logistics reports it (`logistics.ts:2067`).
- Service-fee mirror: `reputationServiceFeeMultiplier` (`reputation.ts:124-130`) = `2 - priceMultiplier`, so a good score lowers fees the farm pays.

## What works

Terms are real: standing changes the shortfall buyback penalty, elevator terms, vet fees and credit spread. A better score costs the farm less.

## What is broken or missing

- Terms are applied in scattered places rather than through one settlement authority; `counterpartyReputationMultipliers` (`reputation.ts:196-205`) exists but is only a readout.
- The forward shortfall formula uses `(2 - terms)`: at score 100 the adder is 0.9x, at score 0 it is 1.1x - a narrow 20% swing on the penalty, not on the contract price itself.
- The vet/credit uses invert the curve (`2 - terms`) so the direction is "higher reputation, lower cost", but nothing documents that inversion next to the multiplier definition.

## Agent impact

The agent can improve its cost of credit and services by standing, but the effect is small and scattered.

## Fix

Centralize the cost/terms inversion in one helper (e.g. `reputationCostMultiplier(score) = 2 - reputationTermsMultiplier(score)`) with a documented direction, and publish the applied terms multiplier in each contract/credit response.
