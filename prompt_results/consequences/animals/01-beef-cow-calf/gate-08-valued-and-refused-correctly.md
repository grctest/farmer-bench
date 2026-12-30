# Gate 8 — Valued and refused correctly

## Verdict

**Partially functional.** Live sale, cull, auction-style fees, processing, calf/cull grading, quarantine, withdrawal, clinical sickness, welfare, and procedure history are all consumed by shared gates. The healthy-purchase BCS bug (F-01) causes a false `CLINICAL_SICK` refusal, so the refusal behavior is not correct for a fresh herd; otherwise the gate is source-complete.

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_livestock` `sell` (head, transport, optional scoped ids; live/cull removal); `send_to_processing`; `process_livestock`; `sell_product` for minted `cull-cow`/`beef-calf` lots; `manage_livestock` `action=movement` / `get_livestock_movements`; `manage_predation` for disposal controls. |
| Registration / availability | All require live livestock; `sell_product` requires the catalog-listed product/inventory; `livestockSaleGate` runs before any live sale/cull/processing removal; `process_livestock` applies wean-state gating for `beef-calf`. |
| Handler | `sellLivestock`, `liveHeadSaleGateBlock`, `livestockSaleGate`, `cullQuoteForHerd`, `cullClassForHerd`, `cullValueCents`, `welfarePremiumMultiplier`, `procedureSaleMultiplier`, `beefCarcassGrade`, `calfCullGrade`, `calfPreSaleQuote`, `cullSettlementCents`, `auctionSale`, `processorDeliveryAcceptance`, and `gradeMultiplier`. |
| Engine mutation | `livestockSaleGate` reads the persisted clinical, quarantine, standstill, control-zone, withdrawal, material-vector, and certificate state; `cullClassForHerd` derives classes from persisted condition, health, breeding/open state, and days open; `beefCarcassGrade`/`calfCullGrade` derive grades from persisted weight, health, disease, welfare, condition, and EPDs; caller price/cull/grade marks are ignored. |
| Scheduler / Night caller | Prices and welfare read the current state; `livestockSaleGate` is called by both the sale and processing handlers, and `processorDeliveryAcceptance` is shared by `send_to_processing` and `processor_queue`. |
| Persisted state | A live sale removes head via `removeHeadAndValue`, appends a `sale` movement, records welfare violations only if the transport record says so, and leaves treatment/quarantine history intact. `process_livestock` mints inventory with origin and grade metadata. |
| Observation / alert | `get_herd_status` shows withdrawal/care/clinical fields, `get_herd_health_status` shows programme status, `cullQuoteForHerd` is used by cull/live outlets, and `buildObservation` contains the same persisted gate state. |
| Recovery action | A refused sale has an explicit enabling path: `CLINICAL_SICK` → `manage_livestock action:treat`; `WITHDRAWAL_*` → `manage_livestock action:inspect`; `QUARANTINE_BLOCK`/`STANDSTILL_BLOCK` → `manage_livestock action:standstill_status`; `CERTIFICATE_REQUIRED` → `manage_livestock action:movement`; deadstock → `husbandry_task action:dispose`. |
| Buyer / disposal gate | Every live outlet consumes `livestockSaleGate`; lot sales consume `lotFoodSafetyBlock`, `lotWithdrawalProbe`, `settledLotPriceCents`, and `worstGrade`; processing uses `processorDeliveryAcceptance`; disposal is not a sale and is blocked from deadstock-sale paths. |
| Ledger / NAV settlement | `livestockSaleBookValueEntries` posts gross proceeds, commission, transport shrinkage, and book-value write-off; cull class/condition/welfare/procedure multipliers apply before cash settlement; NAV uses the same value authority (`weanedHerdNavCents`, `computeNav`). |
| Exact source symbols | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`; `src/farmbench/engine/livestock-processing.ts#beefCarcassGrade`, `#calfCullGrade`, `#calfPreSaleQuote`, `#processorDeliveryAcceptance`, `#cullSettlementCents`; `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`; `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd`, `#liveHeadSaleGateBlock`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`. |
| Evidence class | `source-verified`; no runtime probe. |

## Refusal / anti-laundering checks

- Callers cannot supply a health, condition, carcass-grade, or cull-class upgrade: `cullClassForHerd` and `calfCullGrade` read persisted state; the final price uses `cullQuoteForHerd` with the state-derived `cullClass` and `procedureSaleMultiplier`.
- A restricted treatment requires a live state vet script; `assessTreatmentPrecision` fails closed for missing/mismatched scripts, and `checkLivestockSaleAllowed`/`saleGateForHerd` block until the recorded withdrawal expires.
- Quarantine persists through `livestockSaleGate`, `processorDeliveryAcceptance`, and `migrateHerdHealthStamps`; ownership transfer cannot clear a withdrawal or non-reportable disease.
- A calf cannot be relabeled as a healthy weaner: `process_livestock` requires the persisted wean state and ignores caller age/weight; `weanedSaleProductId` maps `beef_cow_calf` to `beef-calf` only when the herd state is weaned.
- `LIVESTOCK_SALE_GATE_CODES` publishes the complete refusal vocabulary (`CLINICAL_SICK`, `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `WITHDRAWAL_ACTIVE`, `COHORT_MIXED_WITHDRAWAL`, `TRACEABILITY_INCOMPLETE`, `DEADSTOCK_NOT_SALEABLE`, `WORKING_ANIMAL_NOT_SALEABLE`, `CERTIFICATE_REQUIRED`, `IMMATURE_BATCH`, `ANIMAL_NOT_FOUND`) and each has an enabling tool; `CLINICAL_SICK` is checked first so no outlet can remove head or cash on a false clearance.
- **F-01** is the exception: a newly bought healthy beef herd is falsely `clinicalSick` because condition 1 is treated as of clinical concern, blocking all outlets before the herd has had any disease.
