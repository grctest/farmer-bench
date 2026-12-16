# Milk components and SCC — agent-readiness audit

Lens: components, SCC tiers and cold-chain breaks decide saleable milk value.
Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Butterfat/protein adjustments, the SCC
premium/penalty/rejection band, grade labels, tank-temperature dumps and
spoilage all reach the settled milk price, and the sale tool is live. Gaps: the
milk `grade` string is a label over an already-priced multiplier (no separate
grade price step), and the SCC penalty is a two-band step rather than a
continuous tier.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Components, SCC, grade, tank status are readable. |
| 2 | Component pricing | [02-component-pricing.md](02-component-pricing.md) | Fat/protein adjust the multiplier. |
| 3 | SCC adjustment | [03-scc-adjustment.md](03-scc-adjustment.md) | Live in `milkSettlementMultiplier`; rejects at 750k. |
| 4 | Milk grade | [04-milk-grade.md](04-milk-grade.md) | Grade is a label; the multiplier is the price. |
| 5 | Spoilage | [05-spoilage.md](05-spoilage.md) | Warm tank dumps and spoils settled revenue. |
| 6 | Product sale | [06-product-sale.md](06-product-sale.md) | `sell_product` prices from lots, rejects caller prices. |
| 7 | Milk and block | [07-milk-and-block.md](07-milk-and-block.md) | Both outputs are saleable and settled. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash; no committed price probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
