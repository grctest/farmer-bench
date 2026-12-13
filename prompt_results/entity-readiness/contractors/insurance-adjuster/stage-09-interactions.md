# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Functional.** A claim touches policy, loss evidence and ledger state; it does not mutate field inventory or depend on labour.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Non-crop policy id must be a real machine/equipment/structure | `registry/insurance.ts:1279-1290`; `non-crop-insurance.ts#hasInsuredAsset` | source-verified |
| Non-crop loss must come from a recorded incident or active event on the asset | `non-crop-insurance.ts#resolveNonCropLoss`; `registry/insurance.ts:1137-1166`, `:1519-1550` | source-verified |
| Crop policy indemnity reads harvest log and stands but does not mutate them | `indemnityCentsFromPolicy` is pure | source-verified |
| Reporting a loss does not alter inventory | `report_crop_loss` writes only `insurance.policies` and notices (`registry/insurance.ts:646-685`) | source-verified |
| Inventory-backed claim decision uses the shared lot-outlet gate | `registry/insurance.ts#insuranceOutletLotDecision:93-123` |
| No labour or work-order dependency | `insurance.ts` imports no labour/work-order module; handlers do not call work orders | source-verified |
| Sale outlets see claim/lien-free state consistently | lien gate is in the sale paths (`lender.ts#lienSaleGuard`); insurance does not write pledges | source-verified |

## Trace

Enroll non-crop on an asset id -> incident/event recorded -> claim -> `resolveNonCropLoss` reads state -> payout capped by documented loss and policy terms -> ledger. Crop claim -> field stands and harvest log are read only.

## Notes

- The evidence reference is engine-chosen, never the caller's asset label.
- A lot named as evidence is checked through the same refused-lot/fuel gate as other outlets.
