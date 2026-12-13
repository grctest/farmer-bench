# Stage 4 - Sale gates and settlement

Every finishing outlet must use the one authoritative `livestockSaleGate` (arrival standstill, quarantine, withdrawal, certificate, deadstock, clinical sickness) and must post one state-derived cash amount.

## Trace

- **Exposed.** Outlets: `manage_livestock action=auction|processor_delivery` (`registry-livestock-depth.ts`), the live cull sale in `registry-livestock.ts`, `send_to_processing`, and product sales through `sell_livestock_product` (`registry-livestock-sales.ts`). `manage_livestock action=movement` issues the certificate.
- **Reachable.** A freshly bought feeder carries a purchase movement row (no certificate) and a 6-day arrival standstill (`ARRIVAL_STANDSTILL_DAYS`). The agent must wait out the standstill, then issue a movement certificate before any outlet clears `CERTIFICATE_REQUIRED`.
- **Executed.** `auction`, `processor_delivery`, `sellLivestock` and `livestockProductGateBlock` all call `livestockSaleGate` with the same ordinal/tick inputs and no caller verdict. The gate order is clinical sickness, arrival standstill, disease/material-vector quarantine, standstill radius, control zone, withdrawal, deadstock, certificate, broiler maturity. Feedlot has no maturity gate.
- **Effective.** Processor delivery additionally requires welfare `>= 50`, prices the state-derived `beefCarcassGradeForHerd`, enforces the processor slot ledger and applies the late-sale haircut. Auction applies the commission/yardage schedule. `removeHeadAndValue` caps the head/value write-down at book value and requires `valueRemoved + remaining == startingValue`.
- **Observable.** Rejections return specific codes with `enablingTool` (`STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_ACTIVE`, `CERTIFICATE_REQUIRED`, `DEADSTOCK_NOT_SALEABLE`, `CLINICAL_SICK`), `daysRemaining` and blocked ids. `cullQuoteForHerd` is a read-only quote before committing.
- **Settled.** Sale proceeds are posted through the ledger with removed book value offset (`livestockSaleBookValueEntries`); `weanedHerdNavCents` supplies the NAV basis readout.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Ledger/NAV | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| One gate | all outlets | - | - | - | - | [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]] | source-verified |
| Standstill | movement/arrival | `arrivalStandstill` | gate refusal | `movements`, `purchaseOnFile` | - | [[src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill]] | source-verified |
| Certificate | `manage_livestock action=movement` | `issueMovementCertificate` | movement row | `movements[]` | - | [[src/farmbench/engine/livestock-movements.ts#issueMovementCertificate]] | source-verified |
| Processor | `manage_livestock action=processor_delivery` | handler | head/value removal | herd, slots | sale proceeds | [[src/farmbench/tools/livestock/registry-livestock-depth.ts]] | source-verified |
| Auction | `manage_livestock action=auction` | handler | head/value removal | herd | sale proceeds | [[src/farmbench/engine/livestock-processing.ts#cullSettlementCents]] | source-verified |
| Product | `sell_livestock_product` | `sellLivestockProduct` | inventory debit | lots | receivables/cash | [[src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct]] | source-verified |
| Write-down | - | `removeHeadAndValue` | book value | `valueCents` | ledger entries | [[src/farmbench/engine/livestock-value.ts#removeHeadAndValue]] | source-verified |

## Result

**Fully functional.** All finishing outlets share one gate and no caller label can clear a block; settlement is state-derived. No sale amount or gate outcome was runtime-probed.
