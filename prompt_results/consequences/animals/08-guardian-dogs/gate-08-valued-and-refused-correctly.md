# Gate 8 - Valued and refused correctly

Prompt `08-guardian-dogs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Outlets**: none for the dog itself - the catalog `products` list is empty.
- **Gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` includes
  `DEADSTOCK_NOT_SALEABLE`; a dead dog is refused, not sold.
- **Protected-livestock outlets**: sheep/swine/flock sales consume the same persisted condition
  after predation damage.
- **Caller labels**: a dog cannot be relabeled as a product; product mapping comes from the
  catalog species and inventory lot, not a caller string.
- **Disposal**: `src/farmbench/engine/predation.ts#chooseDisposalMethod`,
  `#DISPOSAL_METHODS` (render/compost/bury with exposure scaling).

Result: **PASS** - no phantom product, and collateral use is refused.
