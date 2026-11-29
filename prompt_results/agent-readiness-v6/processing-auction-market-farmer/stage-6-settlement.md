# Stage 6 — Settlement (processing/auction farmer)

**Stage verdict: Fully functional.** Auction/cull cash, processor receivables and `process_livestock` lots settle once; pickups clear once; cash matches the ledger; NAV has no double counting.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Live Night pickup settlement | `settleDueProcessing` `market-system.ts:862`, caller `:324` | source-verified | pass (refutes prior concern) |
| Fees/POST once, receivable removal once | `postLedgerEntry:141`, `processorPickupFromSale:283` | source-verified | pass |
| Inventory lots and NAV, no double count | `scoreFarmRun:968`, `livestockNavValueCents` (`zone-observability.ts`) | source-verified | pass |
| Scheduled-item/ledger invariants | `assertStateInvariants:115` | source-verified | pass |

## Complete trace

- **Public tools:** `manage_livestock action=auction|processor_delivery`, `send_to_processing`, `process_livestock`, `sell_product`.
- **Registration / availability:** as above.
- **Handler → engine:** auction cash immediate; receivable booked for processor; lot minted at processing.
- **Scheduler / Night caller:** `createMarketSystem:198` calls `settleDueProcessing` at `:324` (same-year and cross-year due dates handled, each scheduled receivable removed once).
- **Persisted state / invariants:** scheduled items, receivables, lots; `assertStateInvariants:115`.
- **Observation / alert:** pickup risk in observation.
- **Ledger / NAV:** one posting each; `scoreFarmRun:968`.
- **Repeatability:** two cycles settle cleanly.

No open finding at this stage.
