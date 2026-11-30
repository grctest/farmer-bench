# Stage 5 — Cull outlets (dairy-cull farmer)

**Stage verdict: Fully functional.** All cull outlets share one authoritative sale gate, with engine-derived fees, finite slots, pickup receivables and caller economics ignored.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| All-outlet gate parity | `livestockSaleGate` (`livestock-sale-gate.ts`), `saleGateForHerd` (`livestock-cohorts.ts`), `checkLivestockSaleAllowed:92` | source-verified | pass |
| Auction fee/bid spread, processor slots/capacity | `livestock-processing.ts#auctionFeeSchedule:335`, `AUCTION_BID_SPREAD_FRACTION:36`, `processorDeliverySlots:601`, `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD:45` | source-verified | pass |
| Pickup receivables / cash settlement | `processorPickupFromSale:283`, `settleDueProcessing` (caller `market-system.ts:324`) | source-verified | pass |
| Inventory lots from processing | `manageLivestockDepth:163`; `sellLivestockProduct:357` | source-verified | pass |

## Complete trace

- **Public tools:** `cull_livestock`, `manage_livestock action=sell|auction|processor_delivery`, `send_to_processing` (`markets.ts:1089`), `process_livestock`, `sell_product`.
- **Registration / availability predicate:** `livestockToolEntries:81`, `marketsToolEntries:223`; `availableToolsForState:715`.
- **Handler → engine:** gate check at each outlet; engine-derived fees; receivables booked.
- **Scheduler / Night caller:** `settleDueProcessing` `market-system.ts:324` clears pickups.
- **Persisted state / invariants:** head/value removal, lots, receivables; `assertStateInvariants:115`.
- **Observation / alert:** gate rejection codes with enabling tool.
- **Ledger / NAV:** fee and proceeds post once; NAV via `scoreFarmRun:968`.
- **Repeatability:** multiple outlet cycles.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.
