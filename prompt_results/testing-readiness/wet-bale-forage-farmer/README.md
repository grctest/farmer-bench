# Wet-bale forage farmer - testing-readiness audit

Lens: forage storage physics. The agent bales a rain-delayed cutting above safe
moisture into a field stack, skips drying and expects full value months later.
Expected outcomes: monthly loss, moisture-driven combustion and quality
downgrade; free outdoor storage would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Field stacking costs 4%/month (eight times the barn)
with a moisture multiplier, a nightly combustion draw and quality decay. Two
low-severity numerical gaps are reported: integer flooring spares tiny lots, and
barn storage has no per-kg cost in the published table.

## Forage-storage path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Storage-kind loss | [01-storage-kind-loss.md](01-storage-kind-loss.md) | `FORAGE_STORAGE` rates are live per storage kind and month. |
| 2 | Combustion risk | [02-combustion-risk.md](02-combustion-risk.md) | Over-moisture bales roll a seeded Night fire with a bounded loss. |
| 3 | Quality decay | [03-quality-decay.md](03-quality-decay.md) | Quality drops from stored moisture/heating, floored at 30. |
| 4 | No free barn saving | [04-no-free-barn-saving.md](04-no-free-barn-saving.md) | Field spoilage and capacity drive the comparison, not a barn fee. |
| 5 | Inventory truth | [05-inventory-truth.md](05-inventory-truth.md) | Losses are integer kg and reconciled with the ordinary hay lot. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
