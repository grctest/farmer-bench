# Stage 5 — Cross-instrument gates (crop insurance)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Lien sale gate | `src/farmbench/engine/lender.ts#lienSaleGuard` shared at 17 non-test outlets | Pass |
| Covenants | `#checkLenderCovenants` from day 306; seven tests with 500,000¢ / 0.6 / 1.2 / 200,000¢ | Pass |
| Insurance maintained | `#covenantInputsFromState` → `insuranceMaintained: cropPolicyActiveFor(state, cropId)`; Night omits `cropId` (farm-level test) | Pass with nuance |
| Coverage void at claim | `coverageVoidForFilings` denies indemnity when filings are missing | Pass |
| Claim documents | `cropClaimReadiness` requires filed claim documents before paying | Pass |

Trace: `src/farmbench/engine/lender.ts#covenantResults`; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`.

Nuance (Low, shared OL-B): the Night `insurance_maintained` covenant accepts any active policy because no crop id is supplied; a crop-specific sale path is stricter. No mint path.
