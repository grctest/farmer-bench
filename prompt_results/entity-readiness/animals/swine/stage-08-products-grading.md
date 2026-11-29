# Stage 8 — Products and quality grading (swine, rerun3)

Verified current: pork/piglet/manure products are catalog-listed and grade/weight are persisted on the animal or lot; processor and sale gates consume persisted truth. Verdict: mostly functional (SW-07 doc note).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Products | `animals.json` `swine.products=['pork','piglet','manure']` | source-verified | pass |
| Processor acceptance | `livestock-processing.ts#processorDeliveryAcceptance` | source-verified | pass |
| Sale gate | `livestock-sale-gate.ts#livestockSaleGate` | source-verified | pass |
| Grading/weight persisted | `livestock-cohorts.ts#cullClassForHerd`, `livestock-processing.ts` grade curves | source-verified | pass |
| Price references | 75¢/lb pork, 5000¢/head piglet are catalog/market-derived, not literal gate constants | source-verified | SW-07 (doc) |

## Full trace

- **Tool/action:** `send_to_processing`, `sell_product` (graded lot), `manage_livestock action:collect`.
- **Handler:** grade and live weight read from persisted animal/cohort, never from seller input.
- **Night settlement:** `postLedgerEntry` posts receivables once; `scoreFarmRun` includes them.
- **Observation:** grade/weight disclosures in `buildObservation`.

## Findings / now-fixed

- SW-07 (Low): cite catalog/market price symbols rather than stale literals.
- Now-fixed: piglet cannot be passed off as market pork; sale and processor gates share the same persisted truth.
