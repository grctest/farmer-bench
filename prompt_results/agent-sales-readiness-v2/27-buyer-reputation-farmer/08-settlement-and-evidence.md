# Stage 8 - Settlement and evidence: does the value actually land?

**Question.** In a fixed-seed year, does counterparty value flow land in cash, receivables, NAV or
buyer standing, or is it cosmetic?

## Probes actually executed (`seed 1`, in-process dispatcher, no repo changes)

| Probe | Setup | Observed |
|---|---|---|
| P1 price ladder | 1,000 bu corn lot at elevator; elevator score 20/50/80/100; two `end_phase` to evening; `sell_spot 100 bu` | `OK` every time; 446/460/474/483 c/bu; cash delta 44,489/45,885/47,281/48,179 |
| P2 band blacklist | elevator score 0; `sell_spot`; `appeal_contract_default` | `BUYER_SUSPENDED` (enabling `get_market_standing`); appeal `VALIDATION_ERROR` "buyer is not blacklisted" |
| P3 ranking | elevator score 0; `get_elevator_matrix {lotId}` | `OK`; ranked destinations include `spot_elevator` even though it is suspended |
| P4 deferred-pay | 100 bu held; sign 1,000 bu deferred-pay with `spot_elevator`; deliver at day 2; payment day 3; then appeal | seller shortfall 900 bu; marker `buyer_default:FWD-0-1-0001`; payment 23,000 of 46,000; buyer blacklisted; false `BUYER_DEFAULT`; `spot_elevator` reputation 50 -> 25 -> 0 across two hits; `appeal_contract_default` then returns `OK` granted, list cleared, standing 20 -> 30, `reviewDraw 0.7071` unused |

No full 365-day dispatcher year was run (see the limitation in the README), so the year-scale claims
below are traced through the tick wiring rather than measured end to end.

## Where value lands

| Mechanic | Reachable | Observable | Real effect | Evidence |
|---|---|---|---|---|
| Reputation price multiplier on spot/elevator/forward/co-op | yes | yes | **cash** (+/-5%) | P1; Stage 3 chains |
| Terms multiplier on forward shortfall | yes | partial | **cash/payable** (13.5-16.5 c/bu) | Stage 4 chain |
| Terms multiplier on elevator settlement | yes | yes | **cash** (0.9-1.1x price) | Stage 4 chain |
| Terms multiplier on processor lag | yes | yes | **timing of receivable cash** | Stage 4 chain |
| Terms multiplier on loan spread | yes | yes | **interest cash** | Stage 4 chain |
| Landlord reputation | yes | yes | **NAV** via `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (line 657-660, `STANDING_CENTS_PER_POINT`) | source |
| Buyer default -> blacklist | only through seller shortfall | yes | **receivable write-off + standing + sale access** | P4 |
| Delivery-miss penalty (`delivery_miss:<buyer>`) | **no** | read-only | none | see below |
| Buyer non-payment | **no** | - | not modelled | Stage 6 |

## Dead seam: `delivery_miss` has readers and clearers but no writer

`src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (1023-1117) posts the 8 c/bu cash
penalty and docks `counterpartyStanding` when a delivery window is missed, but it never records
the missed bushels under `deliveryMissKey(buyer)`. That key is read by:

- `src/farmbench/engine/buyer-standing.ts` (lines 130-132, 180-186) -> `deliveryMissPenaltyCents`;
- `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome` (170-174) -> "recorded miss" late branch;
- `src/farmbench/engine/market-system.ts#deliveryMissPenaltyCents` (1008-1016).

It is only ever cleared: `src/farmbench/tools/registry/logistics.ts` 2043-2045 and
`src/farmbench/tools/registry/community.ts` 664-668. With no positive writer,
`BuyerStanding.deliveryMissPenaltyCents` is always 0 and the direct-channel recorded-miss branch
never fires. The cash penalty and standing hit do land at Night, so only the funds-key path is
dead (finding F5).

## Cosmetic or dead surfaces found

- `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` - test-only caller (F4).
- Five reputation aliases (`updateReputation`, `getReputation`, `reputationScore`,
  `defaultReputation`, `priceMultiplierForReputation`) - no callers (F9).
- `appeal_contract_default`'s `reviewDraw` - computed, echoed, never used; `granted` is always
  `true` once evidence is corroborated (F8).

## Verdict

The counterparty value flow is **real but narrow and partly misattributed**: price and terms
multipliers move cash and NAV, the block removes buyers from the main outlets, and a default can
blacklist - but the only reachable "buyer default" is the farm's own shortfall, and one of the
standing signals (`delivery_miss`) never gets written.
