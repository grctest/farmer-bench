# Stage 6 - Sale

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `settle_elevator`, `sell_spot` registered |
| Reachable | Pass - hauled lot / evening spot |
| Executed | Pass (source) |
| Effective | Pass (source) - severe moisture rejection, drying/shrink, grade/mycotoxin gates |
| Observable/recoverable | Pass - `ELEVATOR_REJECTED` points at `manage_storage action=dry_batch` |
| Settled/durable | Pass (source) - one ticket per payment |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Moisture disposition is engine-derived | `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition` | SV |
| Ticket is the single pricing authority | `#buildSettlementTicket` | SV |
| Spot settles through the shared lot price | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/markets.ts#sellSpotLot` | SV |
| Liened lots refuse until release | `src/farmbench/engine/lender.ts#lienSaleGuard` | SV |
| Delivery requirements are enforced | `src/farmbench/tools/registry/logistics.ts:643` (`DELIVERY_REQUIRED`) | SV |

## Trace

- Tools: `settle_elevator` (M/A/E), `sell_spot` (E).
- Availability: delivered lot / evening.
- Handler mutation: lot removal, cash.
- Night: delivery misses.
- Persisted state: ticket rows, inventory.
- Observation: ticket lines and ignored args.
- Ledger/NAV: one posting.
- Rejection/recovery: rejected wet lot can be dried and retried.

## Notes

Both outlets consume the same persisted lot quality; a caller cannot pass a grade or price.
