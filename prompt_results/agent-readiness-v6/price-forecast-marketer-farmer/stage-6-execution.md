# Stage 6 — Execution

Goal: `sell_spot`, `sign_marketing_contract`, `schedule_delivery`, `haul_load`,
`settle_elevator` and direct channels; verify graded-lot quotes, caller-price rejection,
delivery bookings/windows, receivables, collections, missed-window standing/penalties and
once-only settlement.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `marketsToolEntries`, `logisticsToolEntries`, `market-channels` entries spread in `TOOL_REGISTRY` |
| Reachable | Pass | opening inventory + cash; specific refusal codes |
| Executed | Pass (source) | `sellSpotLot` consumes the lot and posts cash/receivables (`src/farmbench/engine/markets.ts:851-979`) |
| Effective | Pass (source) | settlement price is the engine quote; sample-grade lots always settle at the engine quote (`markets.ts:942-949`) |
| Observable | Pass | quote fields, `enablingTool`, refusal code/reason (`market-rhythm.ts:157-178`; `markets.ts:816-847`) |
| Settled/durable | Pass (source) | inventory decremented, ledger balanced, one settlement ticket per payment |
| Repeatable | Pass | `elevatorSettlementTicketId` replay key refuses a second payment |

## Trace

- **Tool/schema:** `sell_spot` requires `crop === lot.productId` and accepts `lotId`,
  `scheduleHaul`, optional `signalRef`; a caller `priceCents` is ignored
  (`src/farmbench/providers/prompt.ts:148`).
- **Registration/availability:** `markets-tool-sell-spot.ts#sellSpotToolEntries`,
  `logistics.ts#logisticsToolEntries`, `markets.ts#marketsToolEntries`,
  `market-channels.ts`, `markets-specialty.ts`.
- **Handler:** the sell-spot closure derives `effectivePrice` from
  `settledPricing.priceCentsPerUnit` × certification premium × bounded advice multiplier
  (`markets-tool-sell-spot.ts:667-684`) and settles the named lot (`:722-744`).
- **Engine mutation:** `sellSpotLot` consumes inventory (`consumeInventoryQuantity`,
  `markets.ts:963`), updates cash (`:958-962`) and posts balanced ledger entries
  (`:965+`).
- **Scheduler/Night caller:** delivery-window misses and contract settlement run in
  `createMarketSystem` Night work (`market-system.ts`; `finance-system.ts`).
- **Persisted state/invariants:** inventory, ledger, `delivery_miss:<channelId>` markers,
  scale tickets, receivables.
- **Observation/alert:** `namedDeadlines` includes signed specialty deliveries
  (`observe-alerts.ts`).
- **Ledger/NAV:** sale proceeds to cash or receivables; collections settle them later.
- **Source symbols:** `spotQuoteForLot`, `sellSpotLot`, `settledLotPriceCents`,
  `applyDeliveryWindowMisses`, `settleDueForwardContracts`, `settleDueCollections`.
- **Evidence class:** source-verified.

## Notes

- Caller price cannot mint: the tool computes the settlement price from state, and
  `sellSpotLot` additionally clamps any non-state-derived caller price to 2× the
  authoritative quote and forces the engine quote for sample-grade lots
  (`markets.ts:942-949`).
- Non-bushel lots are refused for elevator paths through `bushelOnlyLotBlock`; they route
  to spot/direct channels.
- Forward collections have a buyer-default haircut path, but no current public workflow
  writes the buyer-default marker, so buyer nonpayment is not a reachable end-to-end event
  (`lat.md/marketing-channels.md#Forward contracts and collections`). This is a known
  limitation, not a new finding.

Verdict for this stage: **fully functional (source)** for the reachable path. Runtime:
not re-probed.
