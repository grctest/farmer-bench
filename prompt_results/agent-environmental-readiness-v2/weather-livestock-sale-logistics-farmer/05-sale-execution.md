# Stage 5 - Sale execution

## What works (source-verified)

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` is a registered tool with native-friendly arguments (product, unit, herd, quantity) and supports scheduling a processor pickup (`schedulePickup`, `pickupDay` defaulting to +14 days) through `processorPickupFromSale`.
- Every sale passes `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` before head removal, inventory or cash settlement, covering standstill, quarantine, withdrawal, clinical sickness, deadstock and traceability, with enabling tools mapped per code.
- Partial sales apportion head and value deterministically (`removeHeadAndValue`), and processed-lot provenance prevents removing the same head twice.
- The sale mutation is real: inventory lot, cash/receivables and head all change.

## Gaps for an agent

- The pickup scheduling is at sale time only; after booking there is no mutation (stage 3).
- The schema fallback for sale-specific keys is thin for some channels; the tool description carries the arguments (`input-schema-fallbacks.ts`), but a native caller must guess unit options (Low).

## Verdict

**Exposed, reachable and settled**.
