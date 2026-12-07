# Verification - welfare certified

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, catalog JSON):

- Catalog row: 0 years, 8% premium, 1,500c/acre, 1 record, 20% audit, 6 crop ids.
- Shared pipeline verified in the organic audit (status, records-complete gate, audit draw, suspend/reinstate, sale resolution by crop and outlet).
- `recordWelfareReputation` is reported live from the processing sale path by the prompt's resolved notes; `src/farmbench/engine/reputation.ts` exists.

## Not verified

- Whether livestock product sales reach `resolveCertificationSale` with a `cropId` that matches this certification (WF-F01).
- Any runtime outcome or profitability (no probe).
