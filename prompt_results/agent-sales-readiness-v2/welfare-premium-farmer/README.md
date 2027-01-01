# Welfare premium — agent-readiness audit

Lens: welfare scores above 65 pay a premium and below 50 penalize, including
processor acceptance. Persona: an AI agent running one fixed-seed 365-day
season through the public tool surface (no live model provider).

**Verdict: READY — all findings implemented and verified (2027-01-01).** The welfare score is one derived index; the multiplier is paid at both product sale and processor acceptance; a score below the 50 minimum is refused at the processor and flagged on delivery; and care actions (bedding, facilities, health, SCC) move the components. F1 (thresholds beside the band), F2 (explicit discount fields in sale results) and F3 (deterministic two-band settlement/acceptance fixture) are implemented and covered by `tests/unit/engine/sales-readiness-v2-welfare-premium-farmer.test.ts`; see the Implementation status in [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Welfare band and sale terms are readable. |
| 2 | Care actions | [02-care-actions.md](02-care-actions.md) | Bedding, facilities, care ledger move the score. |
| 3 | Premium helper | [03-premium-helper.md](03-premium-helper.md) | Live at the product sale and processor paths. |
| 4 | Penalty band | [04-penalty-band.md](04-penalty-band.md) | Below 50 the multiplier falls to 0.9. |
| 5 | Minimum standard | [05-minimum-standard.md](05-minimum-standard.md) | Below 50 is refused at the processor. |
| 6 | Processor acceptance | [06-processor-acceptance.md](06-processor-acceptance.md) | Rejection refuses; acceptance reprices. |
| 7 | Public sale | [07-public-sale.md](07-public-sale.md) | Engine quote settles, caller prices ignored. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash; no committed probe. |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

Current-tree constants at implementation time (the audit text's 65/8% are
historical): `WELFARE_PREMIUM_FLOOR = 60`, `WELFARE_MAX_PREMIUM = 0.12`,
`WELFARE_MINIMUM_STANDARD = 50`, below-standard band `0.85` at 0 to `0.968` at
49.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
