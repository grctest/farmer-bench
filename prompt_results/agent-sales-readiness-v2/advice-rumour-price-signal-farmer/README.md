# Advice and rumour price signal — agent-readiness audit

Lens: noisy advice and rumours with published accuracy, bias and lag should
improve sale timing. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Advice is priced, delayed, noisy and bounded, and
a fresh price signal really shifts a `sell_spot` quote; rumours are seeded and
delivered. The gaps: the sale shift is capped at 1% while a paid read can cost
15,000-50,000 cents, and `get_info_value` is advisory-only.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_advice` lists sources with accuracy, bias, lag and cost. |
| 2 | Source table | [02-source-table.md](02-source-table.md) | Eight sources, explicit provisional accuracy/bias/lag. |
| 3 | Advice observation | [03-advice-observation.md](03-advice-observation.md) | Noisy value plus a coarse band that cannot recover truth. |
| 4 | Rumour reliability | [04-rumour-reliability.md](04-rumour-reliability.md) | Seven published bands; seeded briefing is a live read. |
| 5 | Tool exposure | [05-tool-exposure.md](05-tool-exposure.md) | Advice tools are registered; info-value is advisory. |
| 6 | Signal-to-sale | [06-signal-to-sale.md](06-signal-to-sale.md) | Fresh price signal moves the quote at most 100 bps. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Signal must be persisted/fresh; caller prices ignored. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash delta, but the cost/edge balance is unproven. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
