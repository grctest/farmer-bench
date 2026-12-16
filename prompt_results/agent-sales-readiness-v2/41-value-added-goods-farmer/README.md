# Value-added goods — agent-readiness audit

Lens: finished cheese, butter, canned and cured goods have published prices and spoilage rejection.
Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live
model provider).

**Verdict: READY-WITH-GAPS.** The processing lines are the live authority for yields, prices and
shelf life, the `sell_product` tool posts finished-good cash at the engine price while ignoring
caller prices, and an expired or spoiled batch is refused before cash. Gaps: lot selection is by
first match, so an expired lot can block a fresh one, and the finished-good price register lives in
engine code rather than catalog/provisional data.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Lines, batches, lots and shelf life are exposed. |
| 2 | Lines | [02-lines.md](02-lines.md) | `PROCESSING_LINES` drives yields, cost and price. |
| 3 | Price helper | [03-price-helper.md](03-price-helper.md) | Live in the `sell_product` path. |
| 4 | Sale tool | [04-sale-tool.md](04-sale-tool.md) | `sell_product` registered and settled. |
| 5 | Spoilage | [05-spoilage.md](05-spoilage.md) | `EXPIRED_PRODUCT` refuses before cash. |
| 6 | Caller price | [06-caller-price.md](06-caller-price.md) | Caller price/grade args ignored. |
| 7 | Probe | [07-probe.md](07-probe.md) | In-date vs expired cash differ by construction. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash lands; no paired lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
