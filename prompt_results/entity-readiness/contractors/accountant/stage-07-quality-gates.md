# Stage 7 - Service quality and gates

Verdict: **Partially functional** (ACT-01, ACT-02, ACT-08).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Accuracy/bias draw applied | confidence from 0.88, 0.02 and the seeded draw; briefQuality bounded | source-verified: `src/farmbench/engine/consultation.ts:555-565` |
| A low-quality roll degrades the result | quality = `confidence * grounding`; below 0.5 the lender key is not filed, below 0.6 the suggestion becomes `seek_second_opinion` | source-verified: `consultation.ts:570-620,660-680` |
| Projection quality changes a downstream gate, not only a label | `file_lender_package` refuses a projection artifact below `MIN_PROJECTION_QUALITY` | source-verified: `consultation.ts:1594-1616`; `src/farmbench/tools/registry/finance-credit.ts:640-665` |
| Quality above the floor matters | **no**: the lender gate is binary at 0.5; a 0.51 and a 0.99 projection have identical effect (ACT-08) | source-verified: `consultation.ts:1585-1616`; `finance-credit.ts:690-720` |
| Election coherent with asset basis | **no**: the marker is written with the current/default asset class regardless of the basis checks `applyTaxElection` would run (ACT-01) | source-verified: `consultation.ts:600-611`; `src/farmbench/engine/tax.ts:262-300` |
| Projection respects the lender document set | key is `lender_doc:cash_flow_projection:<consultId>` and resolves only against a persisted accountant finance reply | source-verified: `consultation.ts:1594-1616`; `lender.ts:63-70` |
| Projection freshness | **no**: the artifact is not checked against `expiresYearIndex/Day` and the key is yearless (ACT-02) | source-verified: `consultation.ts:1594-1616`; `lender.ts:596-635` |

## Notes

- The quality model is real; the gap is that its downstream use is a floor plus a non-expiring key, so high quality and old quality are not distinguished.
