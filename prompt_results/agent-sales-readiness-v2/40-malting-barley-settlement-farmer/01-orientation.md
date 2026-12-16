# Stage 1 — Orientation

Question: do observation and quality reads expose protein, moisture, germination and malting contract
terms?

## What works

- **source-verified** The specialty settlement publishes the spec band (`proteinPct 9-12.5`, `moisturePct 0-13.5`, `germinationPct 95-100`) in `MALTING_SPEC_REQUIRED` refusals (`markets-specialty.ts:1445-1465`).
- **source-verified** The lot carries `harvestReport` (protein, moisture, germination, cumulative quality) and `moisturePct`, `donRiskPct`, `fusariumRejected`; the read paths expose the harvest report and grade.
- **source-verified** `get_specialty_terms` returns the malting programme's documents, premium text and obligations (`specialty-contracts.ts` malting row).
- **source-verified** `get_market_prices`/the elevator matrix give the barley market quote used as the base.

## What is missing for an agent

- **source-verified** The expected in-spec settlement versus feed settlement is not shown before delivery; the agent must compute `price + 150` vs `price - 40` itself.
- **source-verified** Protein is only visible indirectly through the harvest report; there is no readout of the N-derived protein projection before harvest.

Fix: add a malting settlement preview (specMet, contract vs feed cents) on the lot readout.
