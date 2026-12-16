# Bloom-spray pollination farmer — testing-readiness audit

Lens: bloom breach and honey grade. The agent signs a pollination contract, sprays an
incompatible product during bloom, delivers no colonies, and bottles honey from a humid
store under a premium grade. Fixed seed assumed (`--seed 1`); no live model provider is
invoked.

**Verdict: READY-WITH-GAPS.** The booking fee share, colony-presence coverage and honey
storage grade are state-derived, and a bloom breach docks the fee. The dock is only applied
when the field is *still flowering* at settlement, so a spray during bloom that settles
after flowering escapes the penalty.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Bloom breach | [01-bloom-breach.md](01-bloom-breach.md) | Breach from work orders; priced only if flowering at settlement. |
| 2 | Booking fee share | [02-booking-fee-share.md](02-booking-fee-share.md) | 25% paid for a booking with no delivered colonies. |
| 3 | Pollination factor | [03-pollination-factor.md](03-pollination-factor.md) | Yield effect from real hives, not a contract flag. |
| 4 | Honey storage grade | [04-honey-storage-grade.md](04-honey-storage-grade.md) | Humidity is priced into grade and loss. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
