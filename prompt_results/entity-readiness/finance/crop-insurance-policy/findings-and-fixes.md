# Findings and fixes — crop insurance policy

Re-derived from commit `04d291f4c`.

## CI-A — Low [source-verified] — indemnity acre basis exceeds planted acres by up to 5%

- Where: `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (fraud only when `insuredAcres > plantedAcres * 1.05`) and `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` (multiplies by `policy.insuredAcres`).
- Why: at 1.049× the farm collects indemnity on unplanted acres.
- Fix: use `Math.min(policy.insuredAcres, plantedAcres)` as the indemnity acre basis, or make the fraud test exact.
- Positive regression: insured 100, planted 100, shortfall pays on 100.
- Negative regression: insured 104, planted 100 → no overpay (or fraud), not 104.

## CI-B — Low [source-verified] — planted-acre double count can inflate the indemnity

- Where: `#indemnityCentsFromPolicy` sums `harvestLog` acres and current `field.cropStand` acres for the same crop.
- Why: a partially harvested field with a surviving stand counts twice, lowering actual bu/acre and raising the shortfall.
- Fix: count each field once (prefer harvest-log acres when present for that field, else stand acres).
- Positive regression: fully harvested field → plantedAcres equals its physical acres.
- Negative regression: harvest-log + surviving stand on the same acres does not double.

## CI-C — Low [source-verified] — no reputation consequence for a fraudulent claim

- Where: `src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` (`standingNeutral`), `insuranceSettlementNight` fraud branch.
- Why: the fine is posted but no counterparty standing changes; the prompt asks for reputation consequences.
- Fix: if intended, call `recordDefaultReputation(state, adjusterId, fine)` and add a regression; otherwise keep the documented neutrality.
- Positive regression: a fraud finding lowers adjuster standing once.
- Negative regression: a normal claim leaves standing unchanged.

## Prompt-citation notes

- CI-01 (deadlines 74/196/227) is resolved in current source via `RMA_DEADLINES`; CI-02 (fraud cash shortfall posted to payables) is visible in the current fraud branch. Both are historical notes and were re-verified, not re-reported.
