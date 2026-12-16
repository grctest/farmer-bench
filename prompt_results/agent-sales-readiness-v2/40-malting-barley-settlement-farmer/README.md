# Malting barley settlement — agent-readiness audit

Lens: protein, moisture and germination specs decide contract versus feed price. Persona: an AI agent
running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The harvest stamps a malting/feed grade from a real protein band, the specialty
settlement re-checks the full claim with readable reasons, and the premium/discount constants move
cash on both outlets. Gaps: the elevator outlet trusts the lot grade without re-checking the spec
report, and the premium is flat inside the band.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Spec band and reasons exposed at settlement. |
| 2 | Quality | [02-quality.md](02-quality.md) | `maltingBarleyQuality` reads N-derived protein + state. |
| 3 | Premium constants | [03-premium-constants.md](03-premium-constants.md) | 150 c/bu premium, 40 c/bu feed discount consumed. |
| 4 | Settlement | [04-settlement.md](04-settlement.md) | In-spec pays contract, out-of-spec pays feed. |
| 5 | Claim status | [05-claim-status.md](05-claim-status.md) | Claim gates with a readable reason. |
| 6 | Rotation memory | [06-rotation-memory.md](06-rotation-memory.md) | Protein inputs persisted; no multi-year memory. |
| 7 | Probe | [07-probe.md](07-probe.md) | In-spec vs out-of-spec cash differs by construction. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash difference real; no paired lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
