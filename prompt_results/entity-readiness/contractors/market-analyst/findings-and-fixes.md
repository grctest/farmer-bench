# Findings and fixes - `market_analyst`

## MKT-A1 - Low accuracy source costs more than the vet (Low)

- Evidence: The analyst charges 50,000c at 0.60 accuracy (`src/farmbench/engine/info-network.ts:104-112`), more than the 25,000c 0.90-accuracy vet consult (`src/farmbench/engine/consultation.ts:36-43`); nothing in the price explains the ranking.
- Fix: Document what the analyst uniquely covers (market/supply-shock rumours) so the price is justified by scope, not accuracy.
- Positive regression: Status lists the topics the analyst covers beyond other sources.
- Negative regression: A consult on a covered topic is not double-charged.
