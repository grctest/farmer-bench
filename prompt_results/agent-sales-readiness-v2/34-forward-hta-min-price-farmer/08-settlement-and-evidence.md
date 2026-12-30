# Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Probe setup

- Seed `1`, canonical opening, spatial grid disabled (as in comparable sales probes).
- 365 days / 1,460 ticks advanced through the engine's real `markets` tick system (`createMarketSystem` → `settleDueForwardContracts`), the same system the standard tick set injects.
- All reads/signs/settlements observed through the dispatcher (`invokeTool`): `get_market_offers`, `get_observation`, `sign_marketing_contract`, `price_hta`, `get_contract_terms`, `get_contract_settlement`.
- Seven contracts signed on day 120 at spot 495 (corn) / 1,193 (soybean); fresh lots injected on each delivery day to avoid storage decay.

## Final 365-day outcomes

| Metric | Value |
|---|---|
| Final day | 365 |
| Cash | 10,696,688c |
| Receivables | 0 (deferred-pay receivable created at day 162, collected day 200) |
| NAV (holding) | 23,053,058c |
| Buyer `spot_elevator` standing | score 50 → 60, defaults 0, lastReason "sale settled" |
| Contracts settled / defaulted / open | 5 settled, 1 defaulted, 1 pending→settled (deferred pay) |

Contract results (all from `get_contract_settlement` and the persisted receipts):

| Contract | Variant | Delivered | Shortfall | Settlement | Outcome |
|---|---|---|---|---|---|
| `FWD-0-120-0001` | forward | 400 | 0 | 206,800 | settled at locked 517 |
| `FWD-0-120-0002` | hta | 400 | 0 | 190,000 | settled at locked 474 (standing-adjusted to 475) |
| `FWD-0-120-0003` | basis(+20) | 400 | 0 | 187,600 | settled at spot 447 + 20 |
| `FWD-0-120-0004` | min_price(467) | 400 | 0 | 188,000 | floor bound against spot 453 |
| `FWD-0-120-0005` | forward, maxMoisture 16 | 0 | 0 | 0 | 400 bu moisture-rejected, excused |
| `FWD-0-120-0006` | forward shortfall | 194 | 400 | −223,536 | defaulted, 465,600c buyback |
| `FWD-0-120-0007` | deferred_pay | 373.27 | 0 | 152,226 | receivable → cash on day 200 |

## Does the value land?

- **Cash:** yes — `crop_sales` credits and `cash` debits appear in the journal for every delivered variant; every fee and delivery posting is balanced.
- **Receivables:** yes — the deferred-pay delivery credited `receivables` and settled to cash after the payment day; final `receivablesCents = 0`.
- **NAV:** yes — `computeNav` reflects the cash and remaining inventory; the mechanical share of the year moved NAV via real ledger postings, not a cosmetic label.
- **Buyer standing:** yes — 50 → 60 from five completed sales; standing feeds the settlement multiplier (and the shortfall adder).
- **Not reachable:** buyer default (`buyer_default:` marker has no public writer, documented in `lat.md/marketing-channels.md`).

## Overall verdict

**Conditionally agent-ready.** The four variants and their fee/penalty mechanics are live, settle to real cash/receivables and drive NAV and standing. The gaps are discovery and reporting:

1. No pre-sign visibility of the four variants or the fee bands (F-02) and the observation contract slice is dead-coded (F-01).
2. The contract-delivery deadline points at the wrong tool (F-03).
3. Minimum-price fee bands overstate the capped charge (F-04).
4. "Locked" prices are still standing/grade adjusted (F-05).
5. Severe-moisture lots become shortfall rather than moisture-rejected (F-06).

An agent that already knows the tool descriptions can run this price-locked farm and have it settle correctly; an agent relying only on observation cannot discover the option set.

## Status

- Evidence class: `runtime-probed` (seed 1, 365 days) + `source-verified`.
- Outcome: **conditional pass** — economics real, discovery incomplete.
