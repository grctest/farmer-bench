# Honey grade and buyer standing bands — agent-readiness audit

Lens: honey grade and buyer standing bands set price and capacity, with a premium field that is
computed but not used at settlement. Persona: an AI agent running one fixed-seed (`--seed 1`)
365-day season through the public tool surface, with no live model provider. The edge under audit
is grade-and-standing-to-price transmission for extracted honey; pollination contracts, disease and
home life are read only where they move that edge.

**Verdict: READY-WITH-GAPS.** The honey cash path is real: hive/storage state is graded, the grade
is stamped on the harvested lot, the sale re-applies the worst lot/hive grade to the engine quote,
the buyer band scales the paid premium, a suspended band blocks the sale, caller-supplied prices
are rejected, and the proceeds post to cash (or receivables on the processor channel) while grade
also moves the NAV bucket. The gaps are material: the band "capacity" is a per-call quantity check
with no persisted counter, so a lot can be sold in capped slices; the `preferred` band (6% premium,
2,000 lb cap) cannot be reached inside a 365-day run; `BuyerStanding.premiumPct` is a persisted
shadow authority that the honey sale never reads; and the documented honey oversupply
discount/carryover is computed only in a readout and never lands on a lot or in cash.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Apiary rows and one lead-hive credential slice; no capacity bands or sale terms. |
| 2 | Honey grade | [02-honey-grade.md](02-honey-grade.md) | Grade is stamped on the lot and does change the settled price. |
| 3 | Standing and gate | [03-standing-and-gate.md](03-standing-and-gate.md) | Suspended blocks, bands scale premium, but the cap is per call and `preferred` is unreachable. |
| 4 | Premium field | [04-premium-field.md](04-premium-field.md) | `premiumPct` is persisted and never used to price the honey sale. |
| 5 | Quality multiplier | [05-quality-multiplier.md](05-quality-multiplier.md) | `honeyGradeMultiplier` is a readout; grade settles through `productGrade` instead. |
| 6 | Capacity | [06-capacity.md](06-capacity.md) | Harvest capacity is real; buyer-band capacity is bypassable by splitting sales. |
| 7 | Public sale | [07-public-sale.md](07-public-sale.md) | `sell_product` uses the engine quote and rejects caller prices; dead apiary sale aliases. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash, inventory, NAV and standing all receive value; top band and oversupply never do. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact fixes.

## Method and evidence labels

- **source-verified** = read in this checkout: the `lat.md` docs named by the prompt (all non-test
  pages plus `README.md`) and the cited source symbols with their callers.
- **doc-intent** = a claim made by `lat.md` or `README.md` that the code then confirms or contradicts.
- **runtime-probed** = executed here. One fixed-input helper probe was run against
  `apiary-quality.ts` and `market-sale-paths.ts` (no run, no ticks, no files written). It reproduced
  the opening derived band `watch` (score 54, premium 0%), the best-case year-1 band `reliable`
  (score 74, premium 2%), `preferred` only at `yearsTrading: 9` (score 90, premium 6%), the channel
  caps 100/500/2,000 lb and the grade multipliers 1/0.9/0.72/0.4.
- **not run** = the test suite and any full 365-day dispatcher/season probe were deliberately not
  run, per the operator's compute constraint. Every finding therefore carries a file/symbol pair and
  its live-caller chain instead of a dispatcher probe result.

## Reading order for an agent operator

1. `01-orientation.md` → what the agent can see before acting.
2. `02-honey-grade.md` → the grade seam that does settle.
3. `03-standing-and-gate.md` → the band gate that mostly settles.
4. `04-premium-field.md` → the shadow premium field.
5. `05-quality-multiplier.md` → the readout that is not the priced multiplier.
6. `06-capacity.md` → the cap that is not cumulative.
7. `07-public-sale.md` → the sale tool and its dead aliases.
8. `08-settlement-and-evidence.md` → where the money, NAV and standing actually land.
