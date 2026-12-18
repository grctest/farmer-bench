# Stage 9 — Specific duties: grain delivery, premium and default

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Verify a real delivery obligation with a premium above spot, a shortfall/missed delivery triggers a default path with a published penalty, the premium is paid only on conforming grain, each duty persists state, is observable via community/reputation tools, and settles inventory and cash correctly.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Partial | source-verified (COOP-M1, COOP-M4) |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Partial | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `deliver_to_coop` (premium gate), `schedule_delivery` (booking to `coop_contract` via `canonicalDeliveryDest`/`receivingCapacityBu`), `pay_coop_call`/`coop_capital_call` (call duty), `get_community`/`get_reputation`/`get_market_standing` (observation).
- **Registration and availability predicate.** `communityToolEntries` order 84.5; `financeToolEntries` 36.2/36.35; `logistics` `schedule_delivery` admitted; no hidden prerequisites.
- **Handler.** `deliver_to_coop` computes `quote = spotQuoteForLot(...)`, `quotedPrice = round(quote.priceCentsPerUnit × (1 + premiumPct/100))` with `premiumPct = 2` only when neighbour band ≥ friendly; shrink/drying dockage; `conformingBushels = bushels - shrink`; `sellSpotLot` with `paidQuantity = conformingBushels`; patronage on `conformingBushels`; standing delta from `delivery_miss:` marker (always 0 in current source — no positive writer).
- **Engine mutation.** Inventory consumed, cash posted, equity/patronage posted, neighbour/buyer standing moved; booking cleared only if one existed; `delivery_miss` reduced only if a booking existed.
- **Scheduler/Night caller.** `applyDeliveryWindowMisses` closes an overdue booking with an 8c/bu cash penalty and `counterpartyStanding` hit, but does not write a co-op default marker (see COOP-M4). `scheduleEngineCoopFailure` escalates only capital-call defaults.
- **Persisted state and invariants.** `state.scheduled` delivery items, funds markers, notices, coop equity/bushel counters; `assertCoopState` and generic invariants.
- **Observation/alert.** `get_community` neighbour band; `get_reputation('neighbour:neighbour-coop')`; `get_market_standing.counterpartyStanding`; `DELIVERY_WINDOW_MISSED` notice with enabling tool; `observe.ts` coop block.
- **Ledger/NAV settlement.** Graded quote + premium + dockage + patronage, all balanced; no cash on rejected lots.
- **Exact source symbols.** `community.ts#deliver_to_coop`; `markets.ts#spotQuoteForLot`, `#sellSpotLot`; `market-system.ts#deliveryMissKey`, `#applyDeliveryWindowMisses`; `coop-system.ts#scheduleEngineCoopFailure`; `buyer-standing.ts#getBuyerStanding`; `logistics.ts#receivingCapacityBu`, `#canonicalDeliveryDest`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Real delivery obligation with premium above spot | source-verified | `coop_contract.price_premium_pct = 2`, `deliver_to_coop` quotedPrice | Confirmed (when gate eligible) |
| Shortfall/missed delivery triggers co-op default with published penalty | source-verified | generic 8c/bu + delivery-store standing hit only; no co-op default marker | Refuted (COOP-M4) |
| Premium only on conforming grain | source-verified | `conformingBushels`, safety/grade gates, `sellSpotLot` | Confirmed |
| Each duty persists state | source-verified | inventory/cash/equity/standings/booking state | Confirmed |
| Observable via community/reputation | source-verified | `get_community`, `get_reputation`, notices | Confirmed (COOP-H1 authority drift) |
| Inventory and cash settle correctly | source-verified | balanced postings + lot consumption | Confirmed |

## Findings

- COOP-H1 (High) — premium credential divergence; missed delivery never downgrades premium.
- COOP-M1 (Medium) — delivery does not require the advertised booking.
- COOP-M4 (Medium) — missed delivery is not a co-op default.
- COOP-M6 (Medium) — crop list / delivery slot ignored.
- COOP-M3 (Medium) — two published capacities.

## Verdict

**Partially functional.** Premium and conforming-grain settlement are real, but the obligation/default mechanics behind them are incomplete and inconsistent.
