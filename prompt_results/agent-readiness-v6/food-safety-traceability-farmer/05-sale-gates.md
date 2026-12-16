# Stage 5 - Sale gates

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - livestock sell, `sell_product`, `send_to_processing`, direct/finished-good, elevator |
| Reachable | Pass |
| Executed | Pass (source) - gates run before pickup/inventory/cash |
| Effective | **Partial** - raw-lot withdrawal fallback is species-wide without lineage; an unmapped product has none (`H-37-1`) |
| Observable/recoverable | Pass - block codes name enabling tools |
| Settled/durable | Pass (source) - no duplicate posting |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| One livestock sale gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | SV |
| Raw lot without lineage uses species-wide fallback | `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` (lines 90-99) | SV |
| Species mapping may be empty | same function, `PRODUCT_RESIDUE_SPECIES[productId] ?? []` | SV |
| Processed product without source herd ids returns false | same function, lines 86-89 | SV |
| Shared lot consumption block | `#lotConsumptionBlock`, `#sharedOutletLotBlock` | SV |
| Head/value removed once | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | SV |

## Trace

- Tools: sell/process outlets.
- Availability: animal/lot, capacity.
- Handler mutation: head removal, lot consumption, cash.
- Night: processing settlement.
- Persisted state: herd head/value.
- Observation: block reasons.
- Ledger/NAV: sale cash.
- Rejection/recovery: withdrawal/standstill/quarantine block with tool.

## Notes

The source-first correction to the prior note: with lineage omitted the fallback **over-blocks** (species-wide) rather than missing a withdrawal - except when the product id has no species mapping, where it can miss.
