# Stage 7: Harvest and sale

Collecting eggs with the egg/dozen conversion, processing spent hens / meat chickens, and settling every sale outlet.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `sell_product`, `process_livestock`, `send_to_processing`, `manage_livestock sell|auction`; egg unit conversion `product.base_price.unit === 'dozen' ? 12 : 1` (`registry-livestock-sales.ts:530`, `registry-livestock.ts:1571`). |
| Reachable | Partial | Withdrawal/quarantine/standstill and welfare gates apply; not re-probed. |
| Executed | Verified | Processing maps layer→`spent-hens`, broiler→`meat-chicken` (`engine/animal-enterprises.ts:149-150`, `registry-livestock.ts:433-434`). |
| Effective | Partial | Product price is catalog-derived; caller price marks ignored (`lat.md` and registry comments). All-outlet parity is the design intent via `engine/livestock-sale-gate.ts#livestockSaleGate`. |
| Observable | Verified (doc) | Sale refusals publish specific codes (`QUARANTINE_BLOCK`, `CLINICAL_SICK_CODE`, `UNSOUND_LOT`). |
| Settled | Partial | Cash at sale; processing records inventory margin and transfers book value (`engine/livestock-value.ts#livestockSaleBookValueEntries`). |
| Repeatable | Partial | Second flock requires new birds or hatchery cycle. |

## Trace

- Public tool/action: `manage_livestock collect|sell`, `process_livestock`, `send_to_processing`, `sell_product`.
- Registration/availability: markets and livestock-sales groups.
- Handler: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `#speciesForLivestockProduct`.
- Engine mutation: head/value removal and inventory lot minting.
- Scheduler/Night caller: processor slot ledger on Night.
- Persisted state/invariants: movement records, inventory lots, withdrawal stamps.
- Observation/alert: sale-gate refusal codes.
- Ledger/NAV: one-time cash/receivable posting; inventory margin.
- Source symbol: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- Evidence class: source-verified for mapping/conversion; settlement not re-probed.

## Verdict

Partially functional. The processing/egg-unit mappings are present and unified sale gates are the documented authority; this audit did not execute a sale to confirm one-time posting across all outlets.
