# Gate 8 - Valued and refused correctly

Prompt `05-broilers` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Outlets**: `send_to_processing`, `manage_livestock action=sell`, auction, product sale.
- **Gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` including broiler
  maturity (`BROILER_MIN_MARKET_DAYS` 49, weight 90% of market) when
  `allowImmatureLiveSale !== true`, plus standstill/quarantine/withdrawal/deadstock/certificate.
- **Processor**: `processorDeliveryAcceptance` (welfare floor 50, weight bounds, slot capacity);
  `withProcessorSlotBooking`.
- **Grade**: `meatChickenGrade` from persisted weight/FCR/health;
  `applyLateSaleDiscountCents` 5% for a late batch.
- **Caller labels**: ignored.
- **Gap (BR-04)**: three head-removal paths pass `allowImmatureLiveSale: true`, skipping the
  maturity check on those outlets.

Result: **PASS with caveat**.
