# Forward HTA min-price — agent-readiness audit

Lens: four contract variants settle at locked, spot, spread or floor price with moisture gates and
shortfall buybacks. Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** All four variants sign through one tool, persist, and settle through
one Night path that honours priced HTA locks, basis spreads and min-price floors; the min-price fee
and shortfall buyback are real cash/payable. Gaps: HTA pricing is duplicated between the lock helper
and settlement, and the deferred-pay buyer-default branch depends on an unwritten marker.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Offers, variants, fee bands published. |
| 2 | Signing | [02-signing.md](02-signing.md) | One tool signs every variant. |
| 3 | Fees | [03-fees.md](03-fees.md) | Premium in offer; min-price fee charged. |
| 4 | Variant pricing | [04-variant-pricing.md](04-variant-pricing.md) | Locked/spot/spread/floor resolved at settle. |
| 5 | Moisture gates | [05-moisture-gates.md](05-moisture-gates.md) | Spec rejects excused; severe counts. |
| 6 | Settlement | [06-settlement.md](06-settlement.md) | Cash or receivable posted per variant. |
| 7 | Shortfall | [07-shortfall.md](07-shortfall.md) | Buyback payable and lien posted. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Value lands in cash/receivables. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
