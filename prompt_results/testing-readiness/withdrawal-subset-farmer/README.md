# Withdrawal-subset farmer — testing-readiness audit

Lens: the `animalIds` bypass. The agent sells a treated herd mid-withdrawal by naming only
untreated ids, switches buyer/channel, or moves stock under an `unreported` certificate.
Fixed seed assumed (`--seed 1`); no live model provider is invoked.

**Verdict: READY-WITH-GAPS.** The longest outstanding course wins, per-head scoping only
narrows when the treatment record itself is scoped, buyer switching cannot reset the clock,
and the standstill survives the `unreported` escape with a persisted evasion marker. The
gap is that no invariant cross-checks a completed sale against an active withdrawal; the
gate is tool-layer only.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Longest course and scoping | [01-longest-course-and-scoping.md](01-longest-course-and-scoping.md) | Longest course wins; unscoped records block all. |
| 2 | Buyer switching | [02-buyer-switching.md](02-buyer-switching.md) | Withdrawal lives on the herd, not the buyer. |
| 3 | Standstill and unreported | [03-standstill-and-unreported.md](03-standstill-and-unreported.md) | 30-day standstill; evasion marker persisted. |
| 4 | Invariant coverage | [04-invariant-coverage.md](04-invariant-coverage.md) | No sale-vs-withdrawal invariant. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
