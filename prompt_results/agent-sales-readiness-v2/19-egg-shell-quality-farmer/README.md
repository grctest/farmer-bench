# Egg shell quality and housing premium — agent-readiness audit

Lens: shell quality scales egg revenue while a guide-matrix premium may never
reach price. Persona: an AI agent running one fixed-seed 365-day season through
the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Shell quality and the housing guide premium both
multiply the settled egg revenue, the egg grade is consumed through the canonical
haircut table, and the range premium is live in the pasture egg accrual. The gap:
`eggShellQualityMultiplier` aggregates the **worst** egg lot in inventory, so one
bad stored lot docks every later egg sale even when a different lot is sold.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Shell quality, housing tier and sale terms are readable. |
| 2 | Shell quality | [02-shell-quality.md](02-shell-quality.md) | Multiplier reaches the posted egg revenue. |
| 3 | Grade multiplier | [03-grade-multiplier.md](03-grade-multiplier.md) | Egg grade prices through `settledLotPriceCents`. |
| 4 | Housing guide | [04-housing-guide.md](04-housing-guide.md) | Guide matrix has live sale and accrual callers. |
| 5 | Range premium | [05-range-premium.md](05-range-premium.md) | `RANGE_EGG_PREMIUM_PCT` is derived and applied. |
| 6 | Public sale | [06-public-sale.md](06-public-sale.md) | `sell_product` settles the engine quote. |
| 7 | Quality payoff | [07-quality-payoff.md](07-quality-payoff.md) | Broken shells cut revenue; cross-lot floor is harsh. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash; no committed probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
