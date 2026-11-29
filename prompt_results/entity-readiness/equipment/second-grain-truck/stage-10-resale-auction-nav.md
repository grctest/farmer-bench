# Stage 10 — Resale, auction and NAV — Second grain truck

**Stage verdict: Fully functional (source-verified).** Second sale does not disturb the first asset.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `resaleValueAtCondition`/`realisticResaleValueCents` | `machinery.ts:400,477` | source-verified |
| 3% + 15,000¢; 4%/yr, 0.4 floor, ±10% noise | `machinery.ts:1560,1711` | source-verified |
| Lien gate; 7,500¢ fee once in settlement | `machinery.ts:1438`; `machinery-auction.ts:221-270` | source-verified |
| Selling second posts cash/receivable/NAV once on correct ID | `sell_machine` handler | source-verified |

## Complete trace
- **Public tool/action:** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`.
- **Registration/availability:** one sale set; keyed by machine ID.
- **Handler:** `lienSaleGuard`; no buyer price argument.
- **Engine mutation:** second machine removed only; first asset untouched.
- **Scheduler/Night:** one settlement per listing.
- **Persisted state/invariants:** per-ID settlement once.
- **Observation/alert:** `assetSales` slice lists both units with quotes.
- **Ledger/NAV:** balanced equipment↔cash/receivable.
- **Evidence class:** source-verified (auction-fee wording drift Low).
