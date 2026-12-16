# Gate 8 - Valued and refused correctly

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Outlets**: `sellLivestockProduct` (processor, neighbor sale, direct), cull/auction,
  `send_to_processing`.
- **Gate**: `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` derives grade, SCC
  discount, dump share, payable multiplier and disposal cost from persisted state and delegates
  to the shared lot gate; caller fat/protein/SCC/grade overrides are echoed as `ignoredArgs`.
  Refusal codes `LOT_BLOCKED`, `SCC_REJECTED`, `DUMPED`; a refused load pays zero at a posted
  disposal cost.
- **Sale-side settlement**: `#milkSettlementValueCents`, `#milkSettlementMultiplier`,
  `#dumpedMilkLossCents`; `#milkSpoilageShare` applied at sale from tank warmth and days
  uncollected.
- **Withdrawal/hold**: `checkLivestockSaleAllowed`, `milkHoldStatus`, `livestockSaleGate`.
- **Caller labels**: may only lower a grade (`PRODUCT_PRICE_ARGS`, honey grade rule).

Result: **PASS**.
