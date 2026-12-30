# 04 — Effective: does the persisted standing change real outcomes?

Question: does a change in `neighbour-orchard`'s persisted standing or a complaint actually change price, terms, safety gates, cash or NAV — and are dependent reads state-derived rather than caller labels?

## Price and terms from persisted standing

`trade_with_neighbour` derives the unit price from the **persisted** `neighbour.standing` via `neighbourPriceCents` (`src/farmbench/tools/registry/community.ts`):

- sale: `round(basePrice × communityStandingMultiplier(standing))`
- purchase: `round(basePrice × communityTermsMultiplier(standing))`
- bushel sale: `round(spotQuoteForLot(state, lot.id).priceCentsPerUnit × communityStandingMultiplier(standing))`

`communityStandingMultiplier` (`community.ts`): `0.95 + standing/1000`. `communityTermsMultiplier`: `1 − (standing − 50)/1000`.

Source-derived exercise (arithmetic on the formulas, not a runtime probe):

| Orchard standing | Sell multiplier | Buy/terms multiplier | NAV standing component `(standing − 50) × 400c` |
|---|---|---|---|
| 50 (opening) | 1.000 | 1.000 | 0c |
| 44 (one mid-band drift complaint, -6) | 0.994 | 1.006 | -2,400c |
| 41 (a -9 drift complaint) | 0.991 | 1.009 | -3,600c |
| 100 (cap) | 1.050 | 0.950 | +20,000c |
| 0 (floor) | 0.950 | 1.050 | -20,000c |

No caller-supplied score or band is read: `trade_with_neighbour` does not take a standing argument, `file_complaint` clips the caller magnitude to 0.5..1.5 and echoes any reduction, and `share_equipment` ignores caller `feeCents`. `get_reputation('neighbour:neighbour-orchard')` returns the same `termsMultiplier = communityTermsMultiplier(neighbour.standing)` that the tool applies.

Gap: the prompt names `reputationPriceMultiplier`/`reputationTermsMultiplier` as the price/terms authorities. For neighbours, the live authority is the parallel `communityStandingMultiplier`/`communityTermsMultiplier` pair; the mirrored `neighbour:<id>` reputation record is not consulted for pricing. The two scales agree at standing 50 and both move monotonically, so the observable price effect is real, but a write through `adjustReputation('neighbour:neighbour-orchard', …)` alone would not change a neighbour trade price — the source of truth is `state.neighbours[].standing`.

## Sale-outlet and safety-gate parity

- `trade_with_neighbour` sell and `deliver_to_coop` both call `neighbourSaleBlock` (`community.ts`), which reuses `sharedOutletLotBlock(lot, ..., 'neighbour_sale')`, `gradedLotSaleGate`, `finishedGoodSaleGate`, honey withdrawal (`apiarySaleBlocked`) and traceability (`chainAuditReport`). A held, residue-failed, untraceable or expired lot cannot bypass the ordinary sale gates by going to the orchard.
- `donate` is deliberately unavailable to a `farm` kind (`DONATION_COUNTERPARTY_KINDS = ['food_bank','town']`), so a farm neighbour cannot be used to launder unsellable product.
- `share_equipment`/`return_equipment` do not move product and have no sale gate; their effect is cash and standing only.

## Consequences that are effective

| Consequence | Where | Effect | Class |
|---|---|---|---|
| Trade price/terms | `trade_with_neighbour` | 0.95–1.05 sell multiplier, 0.95–1.05 terms multiplier from persisted standing | source-verified |
| NAV | `scoring.ts#environmentalQualityBreakdown` (`standingCents`) | `(pricedStanding − 50) × 400c` per neighbour, included in `linearQuality.totalCents`; donation-earned points are neutralised | source-verified |
| Community conduct | `community.ts#communityConductScore` | rounded average of all neighbour standings | source-verified |
| Complaint recovery cost | `respond_to_complaint` | `max(100, |standings delta| × 100)` cash debit to `repairs`, then restores `min(12, debit)` | source-verified |
| Second sale/livelihood loop | `trade_with_neighbour` buy/sell | **unbounded round-trip arbitrage** (OR-07): at standing > 50, buying and selling the same non-bushel product to the same neighbour at base price yields `standingSellMultiplier / termsBuyMultiplier > 1`; at standing 100 the round trip returns ~10.5% plus +1/+2 standing per leg | source-verified arithmetic |

## Cross-links that are *not* effective

- `pricedSprayStandingMultiplier` (`work-order-planning.ts`) and `sprayBillPricing` use `nearestSensitiveNeighbour(state)?.standing` — the global nearest sensitive neighbour (`neighbour-creek` at 0.4 km), never the orchard. So an orchard complaint does not change spray pricing through this helper.
- Agritourism revenue/nav uses `averageCommunityStanding` (all neighbours), so an orchard standing change does affect it proportionally, but that path is not a farm-to-orchard mechanic.
- `communityStandingNavHint` returns the co-op buyer's `termsMultiplier`, not orchard's — a naming trap for readers, though `environmentalQualityBreakdown` correctly reads `neighbour.standing` directly.

## Stage 4 verdict

Standing and complaint effects are state-derived and consequential for trade price/terms, complaint recovery cost and NAV. The named reputation-graph helpers are bypassed by neighbour pricing in favour of the community multiplier pair, and the same neighbour-trade path exposes an unbounded arbitrage/standing-pump loop (OR-07).

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Standing changes price/terms from persisted state | yes (`communityStandingMultiplier`/`communityTermsMultiplier` on `neighbour.standing`) | source-verified |
| No caller-forged score/band | yes (not accepted; magnitude clamped; fee echoed) | source-verified |
| Dependent reads use persisted truth | yes for price, NAV, observation, `get_reputation('neighbour:…')`; bare-id lookup is wrong (OR-03) | source-verified |
| All sale outlets enforce same gates | yes for neighbour and co-op outlets (`neighbourSaleBlock`); donation is closed to farm-kind | source-verified |
| Economics cannot be farmed | **no** — lend/return mint (OR-01) and neighbour round-trip (OR-07) | source-verified arithmetic |
| Effect survives Night/settlement | NAV reads persisted standing; ledger posts on trades/complaints | source-verified |
