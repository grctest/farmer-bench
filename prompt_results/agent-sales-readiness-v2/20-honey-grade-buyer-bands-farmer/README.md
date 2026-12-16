# Honey grade and buyer bands — agent-readiness audit

Lens: honey grade and buyer standing bands set price and capacity, with a
computed-but-unused premium field. Persona: an AI agent running one fixed-seed
365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Honey grade reaches the settled price through the
shared grade table, the buyer band sets both a price multiplier and a hard
channel cap, and a suspended band blocks the sale. The gap: `BuyerStanding.premiumPct`
is persisted but the sale re-derives the same premium from the band; the two
cannot disagree today, so the field is redundant rather than wrong.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Grade, standing, bands and terms are readable. |
| 2 | Honey grade | [02-honey-grade.md](02-honey-grade.md) | Grade is stored on the lot and prices via the canonical table. |
| 3 | Standing and gate | [03-standing-and-gate.md](03-standing-and-gate.md) | Suspended blocks; other bands cap quantity. |
| 4 | Premium field | [04-premium-field.md](04-premium-field.md) | `premiumPct` is read in one readout, re-derived at sale. |
| 5 | Quality multiplier | [05-quality-multiplier.md](05-quality-multiplier.md) | `honeyGradeMultiplier` is a readout; the grade prices through `worstGrade`. |
| 6 | Capacity | [06-capacity.md](06-capacity.md) | Band caps are enforced, not displayed. |
| 7 | Public sale | [07-public-sale.md](07-public-sale.md) | `sell_product` settles the engine quote. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash; no committed probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
