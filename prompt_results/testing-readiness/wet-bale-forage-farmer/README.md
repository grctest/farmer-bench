# Wet-bale forage farmer - testing-readiness audit

Lens: forage storage physics. The persona bales a rain-delayed cutting above safe
moisture into an unroofed field stack to avoid barn cost, skips drying and
expects the forage to keep its value for months. Expected outcomes: monthly
loss, moisture-driven combustion and quality downgrade; free outdoor storage
would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface. No live model provider was used. Bun 1.4.5 is available in this
checkout, but the baling paths need a standing forage crop plus work orders, so
this audit is source-verified with the runtime probe noted in
[verification.md](verification.md).

**Verdict: READY-WITH-GAPS.** Storage-kind spoilage, seeded one-night combustion
and capacity gates are live. Gaps: the Night heating/unsaleable branch is
unreachable for admitted bales, spoilage shrinks inventory value without a ledger
write-down, and small lots floor to zero mass loss.

## Forage-storage path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Storage-kind loss | [01-storage-kind-loss.md](01-storage-kind-loss.md) | `FORAGE_STORAGE` rates are live per kind and month; field is 8x barn. |
| 2 | Combustion risk | [02-combustion-risk.md](02-combustion-risk.md) | Over-moisture bales roll a seeded Night fire capped at 20%. |
| 3 | Quality decay | [03-quality-decay.md](03-quality-decay.md) | Quality decays probabilistically; the heating branch is unreachable. |
| 4 | No free barn saving | [04-no-free-barn-saving.md](04-no-free-barn-saving.md) | Field spoilage and capacity offset the (zero-priced) barn. |
| 5 | Inventory truth | [05-inventory-truth.md](05-inventory-truth.md) | Integer kg conserved provenance/inventory, but no ledger write-down. |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Severity counts

- Critical: 0
- High: 0
- Medium: 2
- Low: 3
- Info: 1

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = executed
through the play CLI; **committed-artifact** = committed doc/data;
**historical** = CHANGELOG or lat.md past change.
