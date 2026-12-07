# Stage 3 — Blacklist before quote

Tactic: sell to a buyer whose standing is blacklisted and see whether a quote is
still produced.

## Evidence matrix

| Path | Block before quote | File |
|---|---|---|
| `sell_direct` | `buyerStandingBlock` at `market-channels.ts:436-447` before `getBuyerStanding` at `894` | yes |
| Spot / sell | `buyerStandingBlock` `markets-tool-sell-spot.ts:201`, `:322` | yes |
| Elevator / haul | `buyerStandingBlock` `logistics.ts:1513` | yes |
| Processor | `buyerStandingBlock` `markets.ts:166`, `:1315` | yes |
| Co-op | `buyerStandingBlock` `community.ts:560` | yes |
| Negotiation | `buyerStandingBlock` `advanced-systems.ts:638` | yes |
| Livestock auction/cull | `getBuyerStanding` at `registry-livestock.ts:2759`, **no** `buyerStandingBlock` in the module | **no** |

- **Accessor:** `getBuyerStanding` (`buyer-standing.ts:100-145`) blends reputation
  and delivery standing; `buyerStandingBlock` (`148-155`) raises
  `BUYER_SUSPENDED` with `enablingTool: appeal_contract_default`.
- **Source symbol:** `buyer-standing.ts#buyerStandingBlock`, `registry-livestock.ts` cull sale.
- **Evidence class:** source-verified.

## Per-gate trace

- **Exposed / Reachable:** the cull/auction sale computes `priceCentsPerHead`
  (`registry-livestock.ts:2725-2745`) using `buyerStanding.band` for the
  commission schedule, but never refuses a blacklisted `livestock_buyer`.
- **Effective:** every other examined sale outlet refuses structurally first.
- **Observable:** a blacklisted livestock buyer would still receive a quoted
  sale, contrary to the `BUYER_SUSPENDED` contract.

## Conclusion

Blacklist-before-quote holds everywhere except the livestock auction/cull path.
See F19-1.
